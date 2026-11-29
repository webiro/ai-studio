<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;

/**
 * Client for the Python processing service. All failures surface as exceptions
 * so queued jobs can retry and report errors per stage.
 */
class ProcessingClient
{
    private string $base;

    public function __construct(?string $base = null)
    {
        $this->base = rtrim($base ?? env('PROCESSING_URL', 'http://processing:8100'), '/');
    }

    public function extract(string $bytes, string $filename): array
    {
        $res = Http::timeout(120)
            ->attach('file', $bytes, $filename)
            ->post($this->base.'/extraction');

        if (!$res->successful()) {
            throw new \RuntimeException("extraction failed ({$res->status()}): ".\Illuminate\Support\Str::limit($res->body(), 500));
        }
        return $res->json();
    }

    public function chunk(string $text, string $strategy, int $size, int $overlap, int $minLength): array
    {
        $res = Http::timeout(120)->post($this->base.'/chunking', [
            'text' => $text,
            'strategy' => $strategy,
            'chunk_size' => $size,
            'chunk_overlap' => $overlap,
            'min_chunk_length' => $minLength,
        ]);

        if (!$res->successful()) {
            throw new \RuntimeException("chunking failed ({$res->status()}): ".\Illuminate\Support\Str::limit($res->body(), 500));
        }
        return $res->json();
    }
}
