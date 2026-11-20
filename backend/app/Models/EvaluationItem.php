<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EvaluationItem extends Model
{
    protected $fillable = [
        'dataset_id', 'question', 'expected_answer',
        'expected_document_id', 'expected_chunk_index', 'topic',
    ];

    public function dataset()
    {
        return $this->belongsTo(EvaluationDataset::class, 'dataset_id');
    }
}
