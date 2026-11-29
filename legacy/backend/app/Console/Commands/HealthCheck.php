<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Redis;

class HealthCheck extends Command
{
    protected $signature = 'health:check';

    protected $description = 'Verify MySQL, Redis and the processing service are reachable';

    public function handle(): int
    {
        $failures = [];

        try {
            DB::select('select 1');
        } catch (\Throwable $e) {
            $failures[] = 'mysql: '.$e->getMessage();
        }

        try {
            Redis::connection()->ping();
        } catch (\Throwable $e) {
            $failures[] = 'redis: '.$e->getMessage();
        }

        try {
            $url = rtrim(config('services.processing.url', env('PROCESSING_URL', 'http://processing:8100')), '/');
            if (! Http::timeout(5)->get($url.'/health')->successful()) {
                $failures[] = 'processing: unhealthy response';
            }
        } catch (\Throwable $e) {
            $failures[] = 'processing: '.$e->getMessage();
        }

        if ($failures) {
            foreach ($failures as $f) {
                $this->error($f);
            }
            return 1;
        }

        $this->info('all healthy');
        return 0;
    }
}
