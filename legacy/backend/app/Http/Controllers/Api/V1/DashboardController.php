<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Document;
use App\Models\DocumentChunk;
use App\Models\Project;
use App\Services\SettingsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Redis;

class DashboardController extends Controller
{
    public function stats(SettingsService $settings): JsonResponse
    {
        $svcEnv = [
            'mysql' => false,
            'redis' => false,
            'qdrant' => false,
            'processing' => false,
        ];

        try { DB::select('select 1'); $svcEnv['mysql'] = true; } catch (\Throwable) {}
        try { Redis::connection()->ping(); $svcEnv['redis'] = true; } catch (\Throwable) {}

        try {
            $qdrantUrl = 'http://'.env('QDRANT_HOST', 'qdrant').':6333';
            $res = Http::timeout(3)->withHeaders(['api-key' => env('QDRANT_API_KEY', '')])->get($qdrantUrl.'/collections');
            $svcEnv['qdrant'] = $res->successful();
        } catch (\Throwable) {}

        try {
            $res = Http::timeout(3)->get(rtrim(env('PROCESSING_URL', 'http://processing:8100'), '/').'/health');
            $svcEnv['processing'] = $res->successful();
        } catch (\Throwable) {}

        // Unknown values are reported as null, never fabricated.
        $docs = Document::query()
            ->selectRaw("count(*) as total")
            ->selectRaw("sum(case when status = 'indexed' then 1 else 0 end) as indexed")
            ->selectRaw("sum(case when status = 'processing' or status = 'uploaded' then 1 else 0 end) as pending")
            ->selectRaw("sum(case when status = 'failed' then 1 else 0 end) as failed")
            ->first();

        return response()->json(['data' => [
            'projects' => [
                'total' => Project::count(),
                'active' => Project::where('is_active', true)->count(),
            ],
            'documents' => [
                'total' => (int) ($docs->total ?? 0),
                'indexed' => (int) ($docs->indexed ?? 0),
                'pending' => (int) ($docs->pending ?? 0),
                'failed' => (int) ($docs->failed ?? 0),
            ],
            'chunks' => DocumentChunk::count(),
            'queue' => [
                'pending_jobs' => $svcEnv['redis'] ? $this->redisInt('queues:default:delayed') + $this->redisInt('queues:default') : null,
                'failed_jobs' => DB::table('failed_jobs')->count(),
                'workers' => $this->workerCount($settings),
                'paused' => (bool) $settings->get('resources.queue_paused'),
                'safe_mode' => (bool) $settings->get('resources.safe_mode'),
            ],
            'services' => $svcEnv,
            'ram' => $this->hostRam(),
            'recent_activity' => ActivityLog::query()->latest()->limit(10)->get()
                ->map(fn ($l) => ['action' => $l->action, 'status' => $l->status, 'at' => $l->created_at?->toISOString()]),
            'recent_errors' => DB::table('failed_jobs')->latest()->limit(5)->get()
                ->map(fn ($j) => ['id' => $j->id, 'uuid' => $j->uuid, 'failed_at' => $j->failed_at]),
        ]]);
    }

    private function redisInt(string $key): int
    {
        try {
            $len = Redis::connection()->llen($key);
            return is_int($len) ? $len : 0;
        } catch (\Throwable) {
            return 0;
        }
    }

    private function workerCount(SettingsService $settings): int
    {
        return (int) $settings->get('resources.max_workers');
    }

    /** Real host/container memory if readable (cgroup v1/v2), else null = unknown. */
    private function hostRam(): ?array
    {
        $limitFile = '/sys/fs/cgroup/memory.max';
        $usageFile = '/sys/fs/cgroup/memory.current';
        if (!is_readable($limitFile)) {
            $limitFile = '/sys/fs/cgroup/memory/memory.limit_in_bytes';
            $usageFile = '/sys/fs/cgroup/memory/memory.usage_in_bytes';
        }
        if (!is_readable($limitFile) || !is_readable($usageFile)) {
            return null;
        }
        $limit = (int) trim((string) file_get_contents($limitFile));
        $usage = (int) trim((string) file_get_contents($usageFile));
        if ($limit <= 0 || $limit > 1 << 50) {
            return null;
        }
        return [
            'limit_mb' => (int) ($limit / 1048576),
            'used_mb' => (int) ($usage / 1048576),
        ];
    }
}
