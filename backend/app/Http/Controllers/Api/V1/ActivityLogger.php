<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\ActivityLog;
use App\Models\User;

class ActivityLogger
{
    public static function log(?User $user, string $action, $entity = null, string $status = 'ok', array $context = []): void
    {
        try {
            ActivityLog::create([
                'user_id' => $user?->id,
                'project_id' => $entity instanceof \App\Models\Project ? $entity->id : ($entity->project_id ?? null),
                'action' => $action,
                'entity_type' => $entity ? $entity::class : null,
                'entity_id' => $entity?->id,
                'status' => $status,
                'context' => $context ?: null,
            ]);
        } catch (\Throwable) {
            // logging must never break the request
        }
    }
}
