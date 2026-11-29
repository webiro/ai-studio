<?php

namespace Tests\Feature;

use App\Models\Document;
use App\Models\Project;
use App\Models\Provider;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class DocumentPipelineTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;
    private Project $project;

    protected function setUp(): void
    {
        parent::setUp();
        $this->admin = User::factory()->create(['role' => 'admin']);
        $this->project = Project::factory()->create();
        Provider::create([
            'name' => 'Test', 'driver' => 'openai_compatible', 'base_url' => 'https://api.test.com/v1',
            'api_key' => 'sk-test', 'default_model' => 'gpt-x', 'embedding_model' => 'embed-x', 'enabled' => true,
        ]);
    }

    public function test_upload_rejects_unsupported_extension(): void
    {
        $this->actingAs($this->admin, 'sanctum')
            ->post("/api/v1/projects/{$this->project->id}/documents", [
                'file' => \Illuminate\Http\Testing\File::fake()->createWithContent('evil.exe', 'MZ'),
            ])->assertStatus(415);
    }

    public function test_duplicate_upload_is_rejected(): void
    {
        Queue::fake();
        $file = \Illuminate\Http\Testing\File::fake()->createWithContent('doc.txt', "hello world");
        $this->actingAs($this->admin, 'sanctum')
            ->post("/api/v1/projects/{$this->project->id}/documents", ['file' => $file])->assertStatus(201);

        $file2 = \Illuminate\Http\Testing\File::fake()->createWithContent('doc2.txt', "hello world");
        $this->actingAs($this->admin, 'sanctum')
            ->post("/api/v1/projects/{$this->project->id}/documents", ['file' => $file2])->assertStatus(409);
    }

    public function test_upload_dispatches_processing_job(): void
    {
        Queue::fake();
        $file = \Illuminate\Http\Testing\File::fake()->createWithContent('doc.txt', "hello");
        $this->actingAs($this->admin, 'sanctum')
            ->post("/api/v1/projects/{$this->project->id}/documents", ['file' => $file])->assertStatus(201);

        Queue::assertPushed(\App\Jobs\ProcessDocument::class);
    }

    public function test_viewer_cannot_upload(): void
    {
        $viewer = User::factory()->create(['role' => 'viewer']);
        $file = \Illuminate\Http\Testing\File::fake()->createWithContent('doc.txt', "hi");
        $this->actingAs($viewer, 'sanctum')
            ->post("/api/v1/projects/{$this->project->id}/documents", ['file' => $file])->assertStatus(403);
    }

    public function test_pipeline_runs_all_stages_and_indexes(): void
    {
        $doc = Document::create([
            'project_id' => $this->project->id,
            'original_name' => 'doc.txt', 'disk_path' => 'documents/test/doc.txt',
            'mime_type' => 'text/plain', 'file_ext' => 'txt', 'file_size' => 11,
            'sha256' => 'abc', 'status' => 'uploaded',
        ]);
        Storage::disk('local')->put($doc->disk_path, "سلام دنیا");

        // Fake processing service, embeddings and qdrant
        Http::fake([
            '*/extraction' => Http::response([
                'sections' => [['type' => 'paragraph', 'text' => 'سلام دنیا']],
                'raw_text' => 'سلام دنیا', 'meta' => [],
            ]),
            '*/normalize' => Http::response(['normalized' => 'سلام دنیا']),
            '*/chunking' => Http::response([
                'chunk_count' => 1,
                'chunks' => [['index' => 0, 'text' => 'سلام دنیا']],
            ]),
            'https://api.test.com/v1/embeddings' => Http::response([
                'data' => [['index' => 0, 'embedding' => [0.1, 0.2, 0.3]]],
            ]),
        ]);
        $qdrant = \Mockery::mock(\App\Services\QdrantService::class);
        $qdrant->shouldReceive('collectionExists')->andReturn(false);
        $qdrant->shouldReceive('createCollection')->once();
        $qdrant->shouldReceive('upsert')->once()->withArgs(function ($coll, $points) use ($doc) {
            $this->assertCount(1, $points);
            $this->assertSame($doc->id, $points[0]['payload']['document_id']);
            $this->assertSame($this->project->id, $points[0]['payload']['project_id']);
            return true;
        });

        (new \App\Jobs\ProcessDocument($doc))->handle(
            new \App\Services\ProcessingClient('http://fake'),
            new \App\Services\EmbeddingService(),
            $qdrant,
            new \App\Services\SettingsService(),
        );

        $doc->refresh();
        $this->assertEquals('indexed', $doc->status);
        $this->assertEquals(1, $doc->chunk_count);
        $this->assertNotNull($this->project->refresh()->qdrant_collection);
        $this->assertDatabaseHas('document_chunks', ['document_id' => $doc->id, 'embedded' => true]);
        $this->assertNotNull($doc->pipeline['extraction']);
        $this->assertNotNull($doc->pipeline['embedding']);
    }

    public function test_failed_extraction_marks_document_failed(): void
    {
        $doc = Document::create([
            'project_id' => $this->project->id,
            'original_name' => 'doc.txt', 'disk_path' => 'documents/test/doc2.txt',
            'mime_type' => 'text/plain', 'file_ext' => 'txt', 'file_size' => 3,
            'sha256' => 'def', 'status' => 'uploaded',
        ]);
        Storage::disk('local')->put($doc->disk_path, "abc");

        Http::fake(['*/extraction' => Http::response(['error' => 'boom'], 500)]);

        $this->expectException(\RuntimeException::class);
        try {
            (new \App\Jobs\ProcessDocument($doc))->handle(
                new \App\Services\ProcessingClient('http://fake'),
                new \App\Services\EmbeddingService(),
                \Mockery::mock(\App\Services\QdrantService::class),
                new \App\Services\SettingsService(),
            );
        } finally {
            $this->assertEquals('failed', $doc->refresh()->status);
            $this->assertStringContainsString('extraction failed', $doc->error['message']);
        }
    }
}
