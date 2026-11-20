<?php

namespace Tests\Feature;

use App\Models\Document;
use App\Models\Project;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;
use ZipArchive;

class ProjectTransferTest extends TestCase
{
    use RefreshDatabase;

    private function makeZip(Project $project): string
    {
        Storage::disk('local')->put("documents/x/{$project->id}/abc.txt", 'محتوای فارسی سند');
        Document::create([
            'project_id' => $project->id,
            'original_name' => 'doc.txt', 'disk_path' => "documents/x/{$project->id}/abc.txt",
            'mime_type' => 'text/plain', 'file_ext' => 'txt', 'file_size' => 21,
            'sha256' => hash('sha256', 'محتوای فارسی سند'), 'status' => 'indexed',
        ]);

        $zipPath = Storage::disk('local')->path('exports/test.zip');
        Storage::disk('local')->makeDirectory('exports');
        $zip = new ZipArchive();
        $zip->open($zipPath, ZipArchive::CREATE | ZipArchive::OVERWRITE);
        $zip->addFile(Storage::disk('local')->path("documents/x/{$project->id}/abc.txt"), 'documents/'.hash('sha256', 'محتوای فارسی سند').'.txt');
        $zip->addFromString('manifest.json', json_encode([
            'format_version' => 1,
            'project' => ['name' => $project->name, 'slug' => $project->slug, 'description' => 'd', 'settings' => null],
            'documents' => [[
                'original_name' => 'doc.txt', 'file_ext' => 'txt', 'mime_type' => 'text/plain',
                'sha256' => hash('sha256', 'محتوای فارسی سند'), 'size' => 21, 'version' => 1, 'tags' => null,
            ]],
            'files' => [['path' => 'documents/'.hash('sha256', 'محتوای فارسی سند').'.txt', 'sha256' => hash('sha256', 'محتوای فارسی سند')]],
        ], JSON_UNESCAPED_UNICODE));
        $zip->close();
        return $zipPath;
    }

    public function test_import_creates_project_with_documents_and_dispatches_processing(): void
    {
        Queue::fake();
        $admin = User::factory()->create(['role' => 'admin']);
        $source = Project::factory()->create(['name' => 'منبع']);
        $zipPath = $this->makeZip($source);

        $res = $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/projects/import', ['file' => new \Illuminate\Http\UploadedFile($zipPath, 'test.zip', 'application/zip', null, true)])
            ->assertStatus(201);

        $imported = Project::find($res->json('data.id'));
        $this->assertStringContainsString('(imported)', $imported->name);
        $this->assertFalse($imported->is_active); // import starts inactive
        $this->assertEquals(1, \App\Models\Document::where("project_id", $imported->id)->count());
        Queue::assertPushed(\App\Jobs\ProcessDocument::class);
    }

    public function test_import_rejects_bad_manifest(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $badPath = Storage::disk('local')->path('exports/bad.zip');
        Storage::disk('local')->makeDirectory('exports');
        $zip = new ZipArchive();
        $zip->open($badPath, ZipArchive::CREATE | ZipArchive::OVERWRITE);
        $zip->addFromString('manifest.json', '{"format_version": 99}');
        $zip->close();

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/projects/import', ['file' => new \Illuminate\Http\UploadedFile($badPath, 'bad.zip', 'application/zip', null, true)])
            ->assertStatus(422)
            ->assertJsonPath('message', fn ($m) => str_contains($m, 'manifest'));
    }

    public function test_import_rejects_checksum_mismatch(): void
    {
        Queue::fake();
        $admin = User::factory()->create(['role' => 'admin']);
        $source = Project::factory()->create();
        $zipPath = $this->makeZip($source);

        // tamper: rewrite manifest with a wrong checksum
        $zip = new ZipArchive();
        $zip->open($zipPath);
        $manifest = json_decode($zip->getFromName('manifest.json'), true);
        $manifest['files'][0]['sha256'] = str_repeat('0', 64);
        $zip->addFromString('manifest.json', json_encode($manifest, JSON_UNESCAPED_UNICODE));
        $zip->close();

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/projects/import', ['file' => new \Illuminate\Http\UploadedFile($zipPath, 'test.zip', 'application/zip', null, true)])
            ->assertStatus(422);

        Queue::assertNotPushed(\App\Jobs\ProcessDocument::class);
    }

    public function test_viewer_cannot_import(): void
    {
        $viewer = User::factory()->create(['role' => 'viewer']);
        $this->actingAs($viewer, 'sanctum')
            ->postJson('/api/v1/projects/import', ['file' => null])->assertStatus(403);
    }
}
