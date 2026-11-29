<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\SettingsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Redis;

class QueueController extends Controller
{
    public function index(): JsonResponse
    {
        $redis = Redis::connection();

        return response()->json(['data' => [
            'pending' => $this->queueLength($redis, 'queues:default'),
            'delayed' => $this->queueLength($redis, 'queues:default:delayed'),
            'reserved' => $this->queueLength($redis, 'queues:default:reserved'),
            'failed' => collect(DB::table('failed_jobs')->orderByDesc('failed_at')->limit(50)->get())
                ->map(fn ($j) => [
                    'id' => $j->id,
                    'uuid' => $j->uuid,
                    'queue' => $j->queue,
                    'failed_at' => $j->failed_at,
                    'error' => \Illuminate\Support\Str::limit($j->exception, 400),
                ]),
            'paused' => (bool) app(SettingsService::class)->get('resources.queue_paused'),
            'workers' => (int) app(SettingsService::class)->get('resources.max_workers'),
        ]]);
    }

    public function pause(Request $request): JsonResponse
    {
        abort_unless($request->user()?->isAdmin(), 403);
        app(SettingsService::class)->set('resources.queue_paused', true, $request->user()->id);
        return response()->json(['message' => 'queue paused']);
    }

    public function resume(Request $request): JsonResponse
    {
        abort_unless($request->user()?->isAdmin(), 403);
        app(SettingsService::class)->set('resources.queue_paused', false, $request->user()->id);
        return response()->json(['message' => 'queue resumed']);
    }

    public function retry(Request $request, int $id): JsonResponse
    {
        abort_unless($request->user()?->isAdmin(), 403);
        $job = DB::table('failed_jobs')->find($id);
        abort_unless($job, 404);

        // Laravel's built-in queue:retry logic
        \Artisan::call('queue:retry', ['id' => [$job->uuid]]);
        return response()->json(['message' => 'job retried']);
    }

    public function forget(Request $request, int $id): JsonResponse
    {
        abort_unless($request->user()?->isAdmin(), 403);
        $job = DB::table('failed_jobs')->find($id);
        abort_unless($job, 404);
        \Artisan::call('queue:forget', ['id' => $job->uuid]);
        return response()->json(['message' => 'job removed']);
    }

    private function queueLength($redis, string $key): int
    {
        try {
            return $redis->llen($key);
        } catch (\Throwable) {
            return 0;
        }
    }
}
