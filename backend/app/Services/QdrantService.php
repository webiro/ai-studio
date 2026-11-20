<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;

/**
 * Minimal Qdrant REST client. One collection per project ensures hard isolation;
 * every point also carries project_id payload as defense in depth.
 */
class QdrantService
{
    private string $base;
    private string $apiKey;

    public function __construct(?string $base = null, ?string $apiKey = null)
    {
        $this->base = rtrim($base ?? env('QDRANT_URL', 'http://'.env('QDRANT_HOST', 'qdrant').':6333'), '/');
        $this->apiKey = $apiKey ?? env('QDRANT_API_KEY', '');
    }

    private function http(): \Illuminate\Http\Client\PendingRequest
    {
        return Http::timeout(30)->withHeaders(['api-key' => $this->apiKey]);
    }

    public function healthy(): bool
    {
        try {
            return $this->http()->get($this->base.'/collections')->successful();
        } catch (\Throwable) {
            return false;
        }
    }

    public function collectionExists(string $name): bool
    {
        return $this->http()->get($this->base."/collections/{$name}")->successful();
    }

    public function createCollection(string $name, int $dimension): void
    {
        $this->http()->put($this->base."/collections/{$name}", [
            'vectors' => ['size' => $dimension, 'distance' => 'Cosine'],
        ])->throw();
    }

    public function deleteCollection(string $name): void
    {
        $this->http()->delete($this->base."/collections/{$name}")->throw();
    }

    public function upsert(string $collection, array $points): void
    {
        // points: [['id' => int, 'vector' => float[], 'payload' => [...]], ...]
        $this->http()->put($this->base."/collections/{$collection}/points?wait=true", [
            'points' => $points,
        ])->throw();
    }

    public function deleteByDocument(string $collection, int $projectId, int $documentId): void
    {
        $this->http()->post($this->base."/collections/{$collection}/points/delete?wait=true", [
            'filter' => [
                'must' => [
                    ['key' => 'project_id', 'match' => ['value' => $projectId]],
                    ['key' => 'document_id', 'match' => ['value' => $documentId]],
                ],
            ],
        ])->throw();
    }

    public function search(string $collection, array $vector, int $limit, int $projectId): array
    {
        $res = $this->http()->post($this->base."/collections/{$collection}/points/search", [
            'vector' => $vector,
            'limit' => $limit,
            'with_payload' => true,
            'filter' => ['must' => [['key' => 'project_id', 'match' => ['value' => $projectId]]]],
        ])->throw()->json();

        return array_map(fn ($r) => [
            'id' => $r['id'],
            'score' => $r['score'],
            'payload' => $r['payload'] ?? [],
        ], $res['result'] ?? []);
    }
}
