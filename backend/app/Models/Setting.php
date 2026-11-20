<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Setting extends Model
{
    protected $fillable = ['key', 'category', 'type', 'value', 'default_value', 'constraints'];

    protected $casts = [
        'constraints' => 'array',
    ];

    /** Typed accessor: bool/int/string/json by declared type. */
    public function typed(): mixed
    {
        return match ($this->type) {
            'bool' => filter_var($this->value, FILTER_VALIDATE_BOOL),
            'int' => (int) $this->value,
            'json' => json_decode($this->value, true),
            default => $this->value,
        };
    }
}
