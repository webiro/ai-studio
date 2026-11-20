<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\EvaluationDataset;
use App\Models\Project;
use App\Services\EvaluationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EvaluationController extends Controller
{
    public function indexDatasets(Project $project): JsonResponse
    {
        return response()->json(['data' => $project->datasets()->withCount('items')->get()]);
    }

    public function storeDataset(Request $request, Project $project): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'language' => ['sometimes', 'in:fa,en'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.question' => ['required', 'string'],
            'items.*.expected_answer' => ['nullable', 'string'],
            'items.*.expected_document_id' => ['nullable', 'integer'],
            'items.*.expected_chunk_index' => ['nullable', 'integer'],
            'items.*.topic' => ['nullable', 'string', 'max:120'],
        ]);

        $dataset = $project->datasets()->create([
            'name' => $data['name'],
            'language' => $data['language'] ?? 'fa',
        ]);
        foreach ($data['items'] as $item) {
            $dataset->items()->create($item);
        }

        return response()->json(['data' => $dataset->load('items')], 201);
    }

    public function runs(Project $project): JsonResponse
    {
        return response()->json(['data' => \App\Models\EvaluationRun::whereIn('dataset_id',
            $project->datasets()->pluck('id'))->with('dataset')->latest()->get()]);
    }

    public function run(Request $request, Project $project, EvaluationDataset $dataset, EvaluationService $service): JsonResponse
    {
        abort_unless($dataset->project_id === $project->id, 404);
        $topK = (int) $request->validate(['top_k' => ['sometimes', 'integer', 'min:1', 'max:20']])['top_k'] ?? 5;
        try {
            $run = $service->run($dataset, $topK);
        } catch (\RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
        return response()->json(['data' => $run]);
    }
}
