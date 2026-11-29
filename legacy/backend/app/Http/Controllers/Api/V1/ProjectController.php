<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Project;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Str;

class ProjectController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $q = Project::query()->withCount('documents');
        if ($search = $request->query('search')) {
            $q->where('name', 'like', "%{$search}%");
        }
        if ($request->boolean('active_only')) {
            $q->where('is_active', true);
        }
        return response()->json(['data' => $q->orderBy('name')->paginate($request->integer('per_page', 20) ?: 20)]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:2000'],
            'is_active' => ['boolean'],
        ]);
        $data['slug'] = $this->uniqueSlug($data['name']);
        $data['is_active'] ??= true;
        $project = Project::create($data);

        ActivityLogger::log($request->user(), 'project.created', $project);
        return response()->json(['data' => $project], 201);
    }

    public function show(Request $request, Project $project): JsonResponse
    {
        return response()->json(['data' => $project->loadCount('documents')]);
    }

    public function update(Request $request, Project $project): JsonResponse
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:2000'],
            'is_active' => ['sometimes', 'boolean'],
            'settings' => ['sometimes', 'array'],
        ]);
        $project->update($data);

        ActivityLogger::log($request->user(), 'project.updated', $project);
        return response()->json(['data' => $project]);
    }

    public function destroy(Request $request, Project $project): JsonResponse
    {
        $project->delete();
        ActivityLogger::log($request->user(), 'project.deleted', $project);
        return response()->json(['message' => 'deleted']);
    }

    private function uniqueSlug(string $name): string
    {
        $base = Str::slug($name) ?: 'project';
        $slug = $base;
        $i = 1;
        while (Project::withTrashed()->where('slug', $slug)->exists()) {
            $slug = $base.'-'.(++$i);
        }
        return $slug;
    }
}
