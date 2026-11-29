<?php

namespace App\Jobs;

use App\Models\Document;
use App\Models\DocumentChunk;
use App\Models\Project;
use App\Models\Provider;
use App\Services\EmbeddingService;
use App\Services\ProcessingClient;
use App\Services\QdrantService;
use App\Services\SettingsService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Storage;

/**
 * Staged ingestion pipeline: extract → normalize → chunk → embed → index.
 * Each stage records status/duration/error so a retry can skip completed stages.
 * Sequential and memory-light by design (Safe Mode defaults).
 */
class ProcessDocument implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;
    public int $timeout = 900;

    public function __construct(public Document $document)
    {
    }

    public function handle(
        ProcessingClient $processing,
        EmbeddingService $embedding,
        QdrantService $qdrant,
        SettingsService $settings,
    ): void {
        $doc = $this->document->refresh();
        if ($doc->status === 'indexed') {
            return; // already done; avoid unnecessary reprocessing
        }

        if ($this->underRamPressure($settings)) {
            // Safe mode: don't start heavy work under memory pressure; retry shortly.
            $this->release(60);
            return;
        }

        $doc->update(['status' => 'processing']);
        $pipeline = $doc->pipeline ?? [];
        $mark = function (string $stage, float $start, ?string $error = null) use ($doc, &$pipeline) {
            $pipeline[$stage] = [
                'status' => $error ? 'failed' : 'done',
                'duration_ms' => (int) ((microtime(true) - $start) * 1000),
                'error' => $error,
                'at' => now()->toISOString(),
            ];
            $doc->update(['pipeline' => $pipeline]);
        };

        try {
            // 1. Extraction (skip entirely if chunks already exist — retry/resume path)
            if ($doc->chunks()->count() > 0) {
                $extraction = null;
            } elseif (($pipeline['extraction']['status'] ?? null) === 'done' && isset($pipeline['_extraction_result'])) {
                $extraction = $pipeline['_extraction_result'];
            } else {
                $start = microtime(true);
                try {
                    $extraction = $processing->extract(Storage::disk('local')->get($doc->disk_path) ?? '', $doc->original_name);
                    $pipeline['_extraction_result'] = ['raw_text' => \Illuminate\Support\Str::limit($extraction['raw_text'] ?? '', 200_000, '')];
                    $mark('extraction', $start);
                } catch (\Throwable $e) {
                    $mark('extraction', $start, $e->getMessage());
                    throw $e;
                }
                $doc->update(['page_count' => $extraction['meta']['page_count'] ?? $extraction['meta']['sheet_count'] ?? null]);
            }

            // 2. Normalization (only needed when chunking hasn't happened yet)
            $rawText = $pipeline['_extraction_result']['raw_text'] ?? ($extraction['raw_text'] ?? null);
            if ($doc->chunks()->count() > 0) {
                $normalized = null;
            } elseif (($pipeline['normalize']['status'] ?? null) === 'done' && isset($pipeline['_normalized_text'])) {
                $normalized = $pipeline['_normalized_text'];
            } else {
                if ($rawText === null || $rawText === '') {
                    throw new \RuntimeException('nothing to normalize — empty extraction result');
                }
                $start = microtime(true);
                try {
                    $normalized = \Illuminate\Support\Facades\Http::timeout(60)
                        ->post(rtrim(env('PROCESSING_URL', 'http://processing:8100'), '/').'/normalize', ['text' => $rawText])
                        ->throw()->json('normalized');
                    $pipeline['_normalized_text'] = $normalized;
                    $mark('normalize', $start);
                } catch (\Throwable $e) {
                    $mark('normalize', $start, $e->getMessage());
                    throw $e;
                }
            }

            // 3. Chunking (skip if chunks already stored)
            if ($doc->chunks()->count() === 0) {
                $start = microtime(true);
                try {
                    $res = $processing->chunk($normalized, $settings->get('processing.chunking.strategy'),
                        $settings->get('processing.chunking.chunk_size'), $settings->get('processing.chunking.overlap'), 20);
                    $project = $doc->project;
                    foreach ($res['chunks'] as $chunk) {
                        DocumentChunk::create([
                            'document_id' => $doc->id,
                            'project_id' => $doc->project_id,
                            'chunk_index' => $chunk['index'],
                            'text' => $chunk['text'],
                        ]);
                    }
                    unset($pipeline['_extraction_result'], $pipeline['_normalized_text']);
                    $mark('chunking', $start);
                } catch (\Throwable $e) {
                    $mark('chunking', $start, $e->getMessage());
                    throw $e;
                }
            }

            // 4. Embedding + 5. Indexing
            $provider = Provider::where('enabled', true)->orderByDesc('is_default')->first()
                ?? throw new \RuntimeException('no enabled AI provider configured — add one in the panel');
            $model = $provider->embedding_model
                ?? throw new \RuntimeException("provider '{$provider->name}' has no embedding model set");
            $collection = $this->collectionFor($doc->project, $embedding, $provider, $model, $qdrant);

            $start = microtime(true);
            $batchSize = (int) $settings->get('processing.embedding.batch_size');
            try {
                $pending = $doc->chunks()->where('embedded', false)->orderBy('chunk_index')->get();
                foreach ($pending->chunk($batchSize) as $batch) {
                    $vectors = $embedding->embed($provider, $batch->pluck('text')->all(), $model,
                        (int) $settings->get('processing.embedding.timeout'));

                    $points = [];
                    foreach ($batch->values() as $i => $chunk) {
                        $points[] = [
                            'id' => $this->pointId($doc->id, $chunk->chunk_index),
                            'vector' => $vectors[$i],
                            'payload' => [
                                'project_id' => $doc->project_id,
                                'document_id' => $doc->id,
                                'chunk_index' => $chunk->chunk_index,
                                'text' => $chunk->text,
                                'document_version' => $doc->version,
                                'embedding_model' => $model,
                                'original_name' => $doc->original_name,
                                'created_at' => now()->toISOString(),
                            ],
                        ];
                    }
                    $qdrant->upsert($collection, $points);
                    $batch->each(fn ($c) => $c->update(['embedded' => true, 'embedding_model' => $model]));
                }
                $mark('embedding', $start);
            } catch (\Throwable $e) {
                $mark('embedding', $start, $e->getMessage());
                throw $e;
            }

            $doc->update([
                'status' => 'indexed',
                'chunk_count' => $doc->chunks()->count(),
                'embedding_model' => $model,
                'error' => null,
            ]);
        } catch (\Throwable $e) {
            $doc->update([
                'status' => 'failed',
                'error' => ['message' => $e->getMessage()],
            ]);
            throw $e; // let the queue retry with backoff
        }
    }

    private function collectionFor(Project $project, EmbeddingService $embedding, Provider $provider, string $model, QdrantService $qdrant): string
    {
        $collection = $project->qdrant_collection;
        if ($collection && $qdrant->collectionExists($collection)) {
            return $collection;
        }
        $dim = $embedding->probeDimension($provider, $model);
        $collection = $collection ?: "project_{$project->id}";
        $qdrant->createCollection($collection, $dim);
        $project->update(['qdrant_collection' => $collection]);
        return $collection;
    }

    private function pointId(int $documentId, int $chunkIndex): int
    {
        // Deterministic 63-bit id from document + chunk index (collision-safe within project)
        return ($documentId * 1_000_000 + $chunkIndex) & ((1 << 63) - 1);
    }

    private function underRamPressure(SettingsService $settings): bool
    {
        if (!$settings->get('resources.safe_mode')) {
            return false;
        }
        $limitFile = '/sys/fs/cgroup/memory.max';
        $usageFile = '/sys/fs/cgroup/memory.current';
        if (!is_readable($limitFile) || !is_readable($usageFile)) {
            return false; // unknown, don't block
        }
        $limit = (int) trim((string) file_get_contents($limitFile));
        $usage = (int) trim((string) file_get_contents($usageFile));
        if ($limit <= 0 || $limit > 1 << 50) return false;

        $thresholdPercent = 85; // Safe Mode: stop starting heavy jobs above 85% container RAM
        return ($usage / $limit) * 100 >= $thresholdPercent;
    }

    public function failed(\Throwable $e): void
    {
        $this->document->update([
            'status' => 'failed',
            'error' => ['message' => $e->getMessage()],
        ]);
    }
}
