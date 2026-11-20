<?php

namespace Database\Seeders;

use App\Models\User;
use App\Services\SettingsService;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Seed the typed settings registry (Safe Mode defaults, one worker)
        app(SettingsService::class)->seedIfMissing();

        // Initial Super Admin. Password comes from env, never hardcoded.
        $password = env('APP_INITIAL_ADMIN_PASSWORD') ?: \Illuminate\Support\Str::password(16);
        $email = env('APP_INITIAL_ADMIN_EMAIL', 'admin@ai-studio.local');

        $admin = User::query()->firstOrCreate(
            ['email' => $email],
            [
                'name' => 'Super Admin',
                'role' => 'super_admin',
                'password' => $password,
            ],
        );

        if (!env('APP_INITIAL_ADMIN_PASSWORD')) {
            // One-time generated password — printed only in the seeding output.
            $this->command?->warn("Initial admin: {$email}");
            $this->command?->warn("Initial password: {$password}  (store it now — shown once)");
        }
    }
}
