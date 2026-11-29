<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ActivityLog extends Model
{
    protected $fillable = [
        'user_id', 'project_id', 'action', 'entity_type', 'entity_id', 'status', 'context',
    ];

    protected $casts = [
        'context' => 'array',
    ];
}
