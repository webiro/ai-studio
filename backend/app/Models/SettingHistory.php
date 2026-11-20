<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SettingHistory extends Model
{
    protected $table = 'setting_history';
    protected $fillable = ['setting_id', 'old_value', 'new_value', 'user_id'];
}
