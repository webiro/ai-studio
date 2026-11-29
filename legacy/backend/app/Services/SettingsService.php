<?php

namespace App\Services;

use App\Models\Setting;
use App\Models\SettingHistory;
use Illuminate\Support\Facades\Validator;

/**
 * Central settings registry: typed, validated, with defaults and change history.
 * Defaults are intentionally conservative (8GB Mac / Safe Mode).
 */
class SettingsService
{
    public function defaults(): array
    {
        return [
            // category resources
            'resources.max_workers' => ['int', '1', ['min' => 1, 'max' => 8], 'resources'],
            'resources.max_concurrent_jobs' => ['int', '1', ['min' => 1, 'max' => 8], 'resources'],
            'resources.ram_threshold_mb' => ['int', '6000', ['min' => 512, 'max' => 64000], 'resources'],
            'resources.safe_mode' => ['bool', '1', null, 'resources'],
            'resources.queue_paused' => ['bool', '0', null, 'resources'],
            'resources.pause_on_ram_pressure' => ['bool', '1', null, 'resources'],
            // category processing
            'processing.max_upload_mb' => ['int', '50', ['min' => 1, 'max' => 500], 'processing'],
            'processing.max_pdf_pages' => ['int', '300', ['min' => 1, 'max' => 5000], 'processing'],
            'processing.max_excel_rows' => ['int', '50000', ['min' => 10, 'max' => 1000000], 'processing'],
            'processing.chunking.chunk_size' => ['int', '1000', ['min' => 100, 'max' => 4000], 'chunking'],
            'processing.chunking.overlap' => ['int', '150', ['min' => 0, 'max' => 1000], 'chunking'],
            'processing.chunking.strategy' => ['string', 'recursive', ['options' => ['recursive', 'fixed', 'paragraph']], 'chunking'],
            'processing.embedding.batch_size' => ['int', '16', ['min' => 1, 'max' => 128], 'embedding'],
            'processing.embedding.timeout' => ['int', '30', ['min' => 5, 'max' => 300], 'embedding'],
            'processing.embedding.max_retries' => ['int', '3', ['min' => 0, 'max' => 10], 'embedding'],
            // category rag
            'rag.top_k' => ['int', '5', ['min' => 1, 'max' => 20], 'rag'],
            'rag.similarity_threshold' => ['int', '35', ['min' => 0, 'max' => 99], 'rag'], // percent
            'rag.no_answer_threshold' => ['int', '35', ['min' => 0, 'max' => 99], 'rag'],
            'rag.temperature' => ['int', '30', ['min' => 0, 'max' => 200], 'rag'], // x100
            'rag.max_output_tokens' => ['int', '1024', ['min' => 128, 'max' => 8192], 'rag'],
            'rag.system_prompt' => ['string', '', null, 'rag'],
            'rag.citation_mode' => ['string', 'always', ['options' => ['always', 'when_relevant', 'never']], 'rag'],
            'rag.retrieval_strategy' => ['string', 'vector', ['options' => ['vector', 'hybrid']], 'rag'],
        ];
    }

    public function seedIfMissing(): void
    {
        foreach ($this->defaults() as $key => [$type, $value, $constraints, $category]) {
            Setting::query()->firstOrCreate(
                ['key' => $key],
                ['type' => $type, 'value' => $value, 'default_value' => $value, 'constraints' => $constraints, 'category' => $category],
            );
        }
    }

    public function get(string $key): mixed
    {
        $setting = Setting::where('key', $key)->first();
        if (!$setting) {
            $defaults = $this->defaults();
            return isset($defaults[$key]) ? $this->cast($defaults[$key][0], $defaults[$key][1]) : null;
        }
        return $setting->typed();
    }

    private function cast(string $type, string $value): mixed
    {
        return match ($type) {
            'bool' => filter_var($value, FILTER_VALIDATE_BOOL),
            'int' => (int) $value,
            'json' => json_decode($value, true),
            default => $value,
        };
    }

    /** @throws \Illuminate\Validation\ValidationException */
    public function set(string $key, mixed $newValue, ?int $userId): void
    {
        $this->seedIfMissing();
        $setting = Setting::where('key', $key)->firstOrFail();
        $constraints = $setting->constraints;

        $rules = match ($setting->type) {
            'bool' => ['required', 'boolean'],
            'int' => ['required', 'integer'],
            default => ['required', 'string'],
        };
        if ($setting->type === 'int' && $constraints) {
            if (isset($constraints['min'])) $rules[] = 'min:'.$constraints['min'];
            if (isset($constraints['max'])) $rules[] = 'max:'.$constraints['max'];
        }
        if ($setting->type === 'string' && $constraints && isset($constraints['options'])) {
            $rules[] = 'in:'.implode(',', $constraints['options']);
        }

        Validator::validate(['value' => $newValue], ['value' => $rules]);

        $old = $setting->value;
        $setting->value = is_bool($newValue) ? ($newValue ? '1' : '0') : (string) $newValue;
        $setting->save();

        if ($old !== $setting->value) {
            SettingHistory::create([
                'setting_id' => $setting->id,
                'old_value' => $old,
                'new_value' => $setting->value,
                'user_id' => $userId,
            ]);
        }
    }

    public function all(): array
    {
        $this->seedIfMissing();
        return Setting::orderBy('category')->orderBy('key')->get()
            ->map(fn (Setting $s) => [
                'key' => $s->key,
                'category' => $s->category,
                'type' => $s->type,
                'value' => $s->typed(),
                'default' => $this->cast($s->type, $s->default_value),
                'constraints' => $s->constraints,
                'modified' => $s->value !== $s->default_value,
            ])->toArray();
    }
}
