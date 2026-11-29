<?php

namespace App\Services;

use App\Models\Provider;
use Illuminate\Support\Facades\Http;

/**
 * Embedding provider abstraction. OpenAI-compatible /embeddings is the default
 * interface; PastaCloud/others that are OpenAI-compatible work through it too.
 */
class EmbeddingService
{
    public function embed(Provider $provider, array $texts, string $model, int $timeout = 30): array
    {
        if ($texts === []) return [];

        $res = Http::timeout($timeout)->withToken($provider->api_key)
            ->post(rtrim($provider->base_url, '/').'/embeddings', [
                'model' => $model,
                'input' => $texts,
            ]);

        if (!$res->successful()) {
            throw new \RuntimeException("embedding request failed ({$res->status()}): ".\Illuminate\Support\Str::limit($res->body(), 300));
        }

        $json = $res->json();
        $vectors = [];
        foreach ($json['data'] ?? [] as $item) {
            $vectors[$item['index']] = $item['embedding'];
        }
        ksort($vectors);
        return array_values($vectors);
    }

    /** Probe model dimensionality with a tiny input — used before creating a Qdrant collection. */
    public function probeDimension(Provider $provider, string $model): int
    {
        $res = $this->embed($provider, ['dim probe'], $model, 20);
        return count($res[0] ?? throw new \RuntimeException('empty embedding response'));
    }
}
