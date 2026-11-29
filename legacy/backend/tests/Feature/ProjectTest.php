<?php

namespace Tests\Feature;

use App\Models\Project;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProjectTest extends TestCase
{
    use RefreshDatabase;

    public function test_viewer_can_list_but_not_create(): void
    {
        Project::factory()->count(3)->create();
        $viewer = User::factory()->create(['role' => 'viewer']);

        $this->actingAs($viewer, 'sanctum')->getJson('/api/v1/projects')
            ->assertOk()->assertJsonCount(3, 'data.data');

        $this->actingAs($viewer, 'sanctum')->postJson('/api/v1/projects', ['name' => 'X'])
            ->assertStatus(403);
    }

    public function test_admin_can_create_project_with_unique_slug(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($admin, 'sanctum')->postJson('/api/v1/projects', ['name' => 'پشتیبانی فروشگاه'])
            ->assertStatus(201)->assertJsonPath('data.is_active', true);

        $this->actingAs($admin, 'sanctum')->postJson('/api/v1/projects', ['name' => 'پشتیبانی فروشگاه'])
            ->assertStatus(201);

        $this->assertDatabaseCount('projects', 2);
        $slugs = Project::pluck('slug')->all();
        $this->assertCount(2, array_unique($slugs));
    }

    public function test_admin_can_update_and_delete(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $project = Project::factory()->create(['name' => 'Old']);

        $this->actingAs($admin, 'sanctum')->putJson("/api/v1/projects/{$project->id}", ['name' => 'New'])
            ->assertOk()->assertJsonPath('data.name', 'New');

        $this->actingAs($admin, 'sanctum')->deleteJson("/api/v1/projects/{$project->id}")
            ->assertOk();
        $this->assertSoftDeleted('projects', ['id' => $project->id]);
    }

    public function test_unauthenticated_denied(): void
    {
        $this->getJson('/api/v1/projects')->assertStatus(401);
    }
}
