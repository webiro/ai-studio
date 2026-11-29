<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Provider;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProviderController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(['data' => Provider::orderBy('name')->get()->map(fn (Provider $p) => $this->present($p))]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);
        $provider = Provider::create($data);
        ActivityLogger::log($request->user(), 'provider.created', $provider);
        return response()->json(['data' => $this->present($provider)], 201);
    }

    public function update(Request $request, Provider $provider): JsonResponse
    {
        $data = $this->validated($request, partial: true);
        // Empty api_key on update = keep existing (masked UI never echoes secrets)
        if (($data['api_key'] ?? '') === '' || ($data['api_key'] ?? null) === null) {
            unset($data['api_key']);
        }
        $provider->update($data);
        ActivityLogger::log($request->user(), 'provider.updated', $provider);
        return response()->json(['data' => $this->present($provider)]);
    }

    public function destroy(Request $request, Provider $provider): JsonResponse
    {
        $provider->delete();
        ActivityLogger::log($request->user(), 'provider.deleted', $provider);
        return response()->json(['message' => 'deleted']);
    }

    /** Real connection test against the provider endpoint. */
    public function test(Request $request, Provider $provider): JsonResponse
    {
        $ok = false;
        $error = null;
        $sample = null;

        try {
            $res = \Illuminate\Support\Facades\Http::timeout(20)
                ->withToken($provider->api_key)
                ->post(rtrim($provider->base_url, '/').'/chat/completions', [
                    'model' => $provider->default_model,
                    'messages' => [['role' => 'user', 'content' => 'ping']],
                    'max_tokens' => 16,
                ]);
            $ok = $res->successful();
            if (!$ok) {
                $error = 'HTTP '.$res->status().': '.\Illuminate\Support\Str::limit($res->body(), 300);
            } else {
                $sample = $res->json('choices.0.message.content');
            }
        } catch (\Throwable $e) {
            $error = $e->getMessage();
        }

        $provider->update([
            'last_tested_at' => now(),
            'last_test_status' => $ok ? 'ok' : 'error',
        ]);

        return response()->json(['data' => [
            'ok' => $ok,
            'error' => $error,          // never contains the api key
            'sample_response' => $sample,
            'tested_at' => $provider->last_tested_at?->toISOString(),
        ]]);
    }

    private function validated(Request $request, bool $partial = false): array
    {
        $rules = [
            'name' => [$partial ? 'sometimes' : 'required', 'string', 'max:120'],
            'driver' => [$partial ? 'sometimes' : 'required', 'in:openai_compatible,pasta_cloud,anthropic,gemini'],
            'base_url' => [$partial ? 'sometimes' : 'required', 'url', 'max:255'],
            'api_key' => [$partial ? 'sometimes' : 'required', 'string', 'max:255'],
            'default_model' => ['nullable', 'string', 'max:120'],
            'embedding_model' => ['nullable', 'string', 'max:120'],
            'enabled' => ['sometimes', 'boolean'],
            'is_default' => ['sometimes', 'boolean'],
        ];
        $data = $request->validate($rules);
        if (($data['is_default'] ?? false) === true) {
            Provider::query()->where('is_default', true)->update(['is_default' => false]);
        }
        return $data;
    }

    /** Never expose the api key; masked form only. */
    private function present(Provider $p): array
    {
        $key = $p->api_key;
        $masked = $key ? substr($key, 0, 4).'••••••••'.substr($key, -4) : null;

        return [
            'id' => $p->id,
            'name' => $p->name,
            'driver' => $p->driver,
            'base_url' => $p->base_url,
            'api_key_masked' => $masked,
            'has_api_key' => (bool) $key,
            'default_model' => $p->default_model,
            'embedding_model' => $p->embedding_model,
            'enabled' => $p->enabled,
            'is_default' => $p->is_default,
            'last_test_status' => $p->last_test_status,
            'last_tested_at' => $p->last_tested_at?->toISOString(),
        ];
    }
}
