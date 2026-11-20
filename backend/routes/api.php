<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\ProjectController;
use App\Http\Controllers\Api\V1\ProviderController;
use App\Http\Controllers\Api\V1\SettingsController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    // Public
    Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:10,1');

    // Authenticated
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::get('/dashboard', [DashboardController::class, 'stats']);

        // Projects: any authenticated role can read; writes are admin-gated
        Route::get('/projects', [ProjectController::class, 'index']);
        Route::get('/projects/{project}', [ProjectController::class, 'show']);
        Route::middleware('admin')->group(function () {
            Route::post('/projects', [ProjectController::class, 'store']);
            Route::put('/projects/{project}', [ProjectController::class, 'update']);
            Route::delete('/projects/{project}', [ProjectController::class, 'destroy']);
        });

        // Technical settings (admin only)
        Route::middleware('admin')->group(function () {
            Route::get('/settings/technical', [SettingsController::class, 'index']);
            Route::put('/settings/technical', [SettingsController::class, 'update']);
        });

        // Providers (admin only)
        Route::middleware('admin')->group(function () {
            Route::get('/providers', [ProviderController::class, 'index']);
            Route::post('/providers', [ProviderController::class, 'store']);
            Route::put('/providers/{provider}', [ProviderController::class, 'update']);
            Route::delete('/providers/{provider}', [ProviderController::class, 'destroy']);
            Route::post('/providers/{provider}/test', [ProviderController::class, 'test']);
        });
    });
});
