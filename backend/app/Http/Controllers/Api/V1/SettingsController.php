<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\SettingsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SettingsController extends Controller
{
    public function __construct(private SettingsService $settings)
    {
    }

    public function index(): JsonResponse
    {
        return response()->json(['data' => $this->settings->all()]);
    }

    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'values' => ['required', 'array', 'min:1'],
            'values.*.key' => ['required', 'string'],
            'values.*.value' => ['present'],
        ]);

        foreach ($data['values'] as $entry) {
            $this->settings->set($entry['key'], $entry['value'], $request->user()->id);
        }

        return response()->json(['data' => $this->settings->all()]);
    }
}
