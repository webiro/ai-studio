<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EvaluationRun extends Model
{
    protected $fillable = [
        'dataset_id', 'project_id', 'embedding_model', 'top_k',
        'recall_at_k', 'precision_at_k', 'mrr', 'hit_rate',
        'avg_latency_ms', 'details',
    ];

    protected $casts = [
        'details' => 'array',
        'recall_at_k' => 'float',
        'precision_at_k' => 'float',
        'mrr' => 'float',
        'hit_rate' => 'float',
    ];

    public function dataset()
    {
        return $this->belongsTo(EvaluationDataset::class, 'dataset_id');
    }
}
