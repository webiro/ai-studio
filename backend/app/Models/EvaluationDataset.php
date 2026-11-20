<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EvaluationDataset extends Model
{
    protected $fillable = ['project_id', 'name', 'language'];

    public function items()
    {
        return $this->hasMany(EvaluationItem::class);
    }

    public function runs()
    {
        return $this->hasMany(EvaluationRun::class);
    }
}
