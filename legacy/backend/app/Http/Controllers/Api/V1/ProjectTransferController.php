<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Jobs\ProcessDocument;
use App\Models\Project;
use App\Services\ProjectTransferService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ProjectTransferController extends Controller
{
    public function export(Request $request, Project $project, ProjectTransferService $transfer): JsonResponse
    {
        abort_unless($request->user()?->isAdmin(), 403);
        $filename = $transfer->export($project);
        ActivityLogger::log($request->user(), 'project.exported', $project);
        return response()->json(['data' => [
            'download_url' => url('/api/v1/exports/'.rawurlencode(basename($filename))),
            'file' => basename($filename),
        ]]);
    }

    public function download(Request $request, string $file)
    {
        abort_unless($request->user()?->isAdmin(), 403);
        // Path traversal guard: only allow our exact naming pattern
        abort_unless(preg_match('/^project-\d+-\d{14}\.zip$/', $file), 404);
        $path = 'exports/'.$file;
        abort_unless(Storage::disk('local')->exists($path), 404);
        return Storage::disk('local')->download($path, $file);
    }

    public function import(Request $request, ProjectTransferService $transfer): JsonResponse
    {
        abort_unless($request->user()?->isAdmin(), 403);
        $data = $request->validate(['file' => ['required', 'file', 'extensions:zip', 'max:512000']]);

        $zipPath = $request->file('file')->getRealPath();
        try {
            $project = $transfer->import($zipPath);
        } catch (\RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }

        // Re-embed all imported documents through the normal pipeline
        foreach ($project->documents as $doc) {
            ProcessDocument::dispatch($doc);
        }

        ActivityLogger::log($request->user(), 'project.imported', $project);
        return response()->json(['data' => $project], 201);
    }
}
