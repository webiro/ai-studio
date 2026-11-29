<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Jobs\ProcessDocument;
use App\Models\Document;
use App\Models\Project;
use App\Services\DocumentService;
use App\Services\SettingsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class DocumentController extends Controller
{
    public function index(Request $request, Project $project): JsonResponse
    {
        $q = $project->documents()->withTrashed(false);
        if ($status = $request->query('status')) {
            $q->where('status', $status);
        }
        if ($search = $request->query('search')) {
            $q->where('original_name', 'like', "%{$search}%");
        }
        return response()->json(['data' => $q->orderByDesc('created_at')
            ->paginate($request->integer('per_page', 30) ?: 30)]);
    }

    public function store(Request $request, Project $project, DocumentService $documents): JsonResponse
    {
        $this->authorizeAdmin();
        $data = $request->validate([
            'file' => ['required', 'file', 'max:'.((int) app(SettingsService::class)->get('processing.max_upload_mb') * 1024)],
            'allow_duplicate' => ['sometimes', 'boolean'],
        ]);

        $result = $documents->store($project, $request->file('file'), $request->boolean('allow_duplicate'));

        if (isset($result['error'])) {
            return response()->json(['message' => $result['error']], 415);
        }
        if (isset($result['duplicate'])) {
            return response()->json([
                'message' => 'duplicate file already exists in this project',
                'data' => $result['duplicate'],
            ], 409);
        }

        $doc = $result['document'];
        ActivityLogger::log($request->user(), 'document.uploaded', $doc, context: ['size' => $doc->file_size]);
        ProcessDocument::dispatch($doc);

        return response()->json(['data' => $doc], 201);
    }

    public function show(Request $request, Project $project, Document $document): JsonResponse
    {
        abort_unless($document->project_id === $project->id, 404);
        return response()->json(['data' => $document->loadCount('chunks')]);
    }

    public function chunks(Request $request, Project $project, Document $document): JsonResponse
    {
        abort_unless($document->project_id === $project->id, 404);
        return response()->json(['data' => $document->chunks()
            ->orderBy('chunk_index')
            ->paginate($request->integer('per_page', 50) ?: 50)]);
    }

    public function destroy(Request $request, Project $project, Document $document, DocumentService $documents): JsonResponse
    {
        $this->authorizeAdmin();
        abort_unless($document->project_id === $project->id, 404);

        // Remove vectors first, then chunks + file
        if ($project->qdrant_collection) {
            try {
                app(\App\Services\QdrantService::class)->deleteByDocument($project->qdrant_collection, $project->id, $document->id);
            } catch (\Throwable $e) {
                return response()->json(['message' => 'vector cleanup failed: '.$e->getMessage()], 500);
            }
        }
        $documents->delete($document);
        ActivityLogger::log($request->user(), 'document.deleted', $document);
        return response()->json(['message' => 'deleted']);
    }

    public function reprocess(Request $request, Project $project, Document $document): JsonResponse
    {
        $this->authorizeAdmin();
        abort_unless($document->project_id === $project->id, 404);

        $document->chunks()->delete();
        $document->update(['status' => 'uploaded', 'pipeline' => null, 'error' => null]);
        ProcessDocument::dispatch($document->refresh());

        ActivityLogger::log($request->user(), 'document.reprocess', $document);
        return response()->json(['data' => $document->refresh()]);
    }

    public function retry(Request $request, Project $project, Document $document): JsonResponse
    {
        $this->authorizeAdmin();
        abort_unless($document->project_id === $project->id, 404);
        abort_unless($document->status === 'failed', 409, 'document is not in failed state');

        // Retry continues from the last successful stage (pipeline state kept)
        $document->update(['status' => 'processing', 'error' => null]);
        ProcessDocument::dispatch($document->refresh());
        return response()->json(['data' => $document->refresh()]);
    }

    public function download(Request $request, Project $project, Document $document)
    {
        abort_unless($document->project_id === $project->id, 404);
        abort_unless(Storage::disk('local')->exists($document->disk_path), 404);
        return Storage::disk('local')->download($document->disk_path, $document->original_name);
    }

    private function authorizeAdmin(): void
    {
        abort_unless(auth()->user()?->isAdmin(), 403, 'Admin role required.');
    }
}
