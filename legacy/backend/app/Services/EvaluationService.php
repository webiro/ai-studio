<?php

namespace App\Services;

use App\Models\EvaluationDataset;
use App\Models\EvaluationRun;
use App\Models\Project;
use App\Models\Provider;

/**
 * Persian retrieval evaluation: runs every dataset item against live Qdrant
 * retrieval and computes Recall@K, Precision@K, MRR and Hit Rate.
 * Nothing is fabricated — items with no reference are excluded from scoring.
 */
class EvaluationService
{
    public function __construct(
        private EmbeddingService $embedding,
        private QdrantService $qdrant,
    ) {
    }

    public function run(EvaluationDataset $dataset, int $topK = 5): EvaluationRun
    {
        $project = $dataset->project;
        $provider = Provider::where('enabled', true)->orderByDesc('is_default')->first()
            ?? throw new \RuntimeException('no enabled provider with embedding model');

        $collection = $project->qdrant_collection
            ?? throw new \RuntimeException('project has no indexed collection yet');

        $items = $dataset->items()->whereNotNull('expected_document_id')->get();
        throw_if($items->isEmpty(), \RuntimeException::class, 'dataset has no scorable items (missing reference documents)');

        $sumRecall = $sumPrecision = $sumMrr = $hits = 0.0;
        $latencies = [];
        $details = [];

        foreach ($items as $item) {
            $started = microtime(true);
            $vector = $this->embedding->embed($provider, [$item->question], $provider->embedding_model)[0]
                ?? throw new \RuntimeException('embedding failed for question: '.$item->id);
            $results = $this->qdrant->search($collection, $vector, $topK, $project->id);
            $latencies[] = (int) ((microtime(true) - $started) * 1000);

            $rank = null;
            $matching = 0;
            foreach ($results as $i => $r) {
                if ((int) ($r['payload']['document_id'] ?? 0) === (int) $item->expected_document_id) {
                    $matching++;
                    $rank ??= $i + 1;
                }
            }

            $sumRecall += min(1, $matching / max(1, $this->expectedChunkCount($item->expected_document_id, $topK)));
            $sumPrecision += $matching / max(1, count($results));
            $sumMrr += $rank ? 1 / $rank : 0;
            $hits += $rank !== null ? 1 : 0;

            $details[] = [
                'item_id' => $item->id,
                'question' => \Illuminate\Support\Str::limit($item->question, 120),
                'rank' => $rank,
                'matching' => $matching,
                'scores' => array_map(fn ($r) => round($r['score'], 3), $results),
            ];
        }

        $n = max(1, $items->count());

        return EvaluationRun::create([
            'dataset_id' => $dataset->id,
            'project_id' => $project->id,
            'embedding_model' => $provider->embedding_model,
            'top_k' => $topK,
            'recall_at_k' => round($sumRecall / $n, 4),
            'precision_at_k' => round($sumPrecision / $n, 4),
            'mrr' => round($sumMrr / $n, 4),
            'hit_rate' => round($hits / $n, 4),
            'avg_latency_ms' => (int) (array_sum($latencies) / max(1, count($latencies))),
            'details' => $details,
        ]);
    }

    private function expectedChunkCount(int $documentId, int $topK): int
    {
        $count = \App\Models\DocumentChunk::where('document_id', $documentId)->where('embedded', true)->count();
        return min(max($count, 1), $topK);
    }
}
