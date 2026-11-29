<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Document extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'project_id', 'original_name', 'disk_path', 'mime_type', 'file_ext',
        'file_size', 'sha256', 'status', 'version', 'page_count', 'chunk_count',
        'error', 'tags', 'pipeline', 'embedding_model',
    ];

    protected $casts = [
        'error' => 'array',
        'tags' => 'array',
        'pipeline' => 'array',
    ];

    public function project()
    {
        return $this->belongsTo(Project::class);
    }

    public function chunks()
    {
        return $this->hasMany(DocumentChunk::class);
    }
}
