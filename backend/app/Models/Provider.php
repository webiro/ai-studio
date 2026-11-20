<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Provider extends Model
{
    protected $fillable = [
        'name', 'driver', 'base_url', 'api_key', 'default_model',
        'embedding_model', 'enabled', 'is_default', 'last_tested_at', 'last_test_status',
    ];

    protected $casts = [
        'api_key' => 'encrypted',
        'enabled' => 'boolean',
        'is_default' => 'boolean',
        'last_tested_at' => 'datetime',
    ];
}
