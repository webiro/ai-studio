<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DocumentChunk extends Model
{
    protected $fillable = [
        'document_id', 'project_id', 'chunk_index', 'text',
        'metadata', 'embedding_model', 'embedded',
    ];

    protected $casts = [
        'metadata' => 'array',
        'embedded' => 'boolean',
    ];

    public function document()
    {
        return $this->belongsTo(Document::class);
    }
}
