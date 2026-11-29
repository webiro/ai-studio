<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SettingsTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_reads_settings_with_defaults(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $res = $this->actingAs($admin, 'sanctum')->getJson('/api/v1/settings/technical')->assertOk();
        $data = collect($res->json('data'));
        $this->assertEquals(1, $data->firstWhere('key', 'resources.max_workers')['value']);
        $this->assertTrue($data->firstWhere('key', 'resources.safe_mode')['value']);
    }

    public function test_admin_updates_setting_within_constraints(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $this->actingAs($admin, 'sanctum')->putJson('/api/v1/settings/technical', [
            'values' => [['key' => 'rag.top_k', 'value' => 8]],
        ])->assertOk();
        $this->assertDatabaseHas('settings', ['key' => 'rag.top_k', 'value' => '8']);
    }

    public function test_setting_update_rejects_out_of_range(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $this->actingAs($admin, 'sanctum')->putJson('/api/v1/settings/technical', [
            'values' => [['key' => 'rag.top_k', 'value' => 999]],
        ])->assertStatus(422);
    }

    public function test_viewer_cannot_update_settings(): void
    {
        $viewer = User::factory()->create(['role' => 'viewer']);
        $this->actingAs($viewer, 'sanctum')->putJson('/api/v1/settings/technical', [
            'values' => [['key' => 'rag.top_k', 'value' => 3]],
        ])->assertStatus(403);
    }
}
