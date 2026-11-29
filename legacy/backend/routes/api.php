<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\ChatController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\EvaluationController;
use App\Http\Controllers\Api\V1\DocumentController;
use App\Http\Controllers\Api\V1\ProjectTransferController;
use App\Http\Controllers\Api\V1\QueueController;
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

        // Documents
        Route::get('/projects/{project}/documents', [DocumentController::class, 'index']);
        Route::get('/projects/{project}/documents/{document}', [DocumentController::class, 'show']);
        Route::get('/projects/{project}/documents/{document}/chunks', [DocumentController::class, 'chunks']);
        Route::get('/projects/{project}/documents/{document}/download', [DocumentController::class, 'download']);
        Route::middleware('admin')->group(function () {
            Route::post('/projects/{project}/documents', [DocumentController::class, 'store']);
            Route::delete('/projects/{project}/documents/{document}', [DocumentController::class, 'destroy']);
            Route::post('/projects/{project}/documents/{document}/reprocess', [DocumentController::class, 'reprocess']);
            Route::post('/projects/{project}/documents/{document}/retry', [DocumentController::class, 'retry']);
        });

        // Chat (RAG)
        Route::post('/projects/{project}/chat', [ChatController::class, 'ask']);
        Route::get('/projects/{project}/conversations', [ChatController::class, 'conversations']);

        // Evaluation
        Route::get('/projects/{project}/evaluation/datasets', [EvaluationController::class, 'indexDatasets']);
        Route::post('/projects/{project}/evaluation/datasets', [EvaluationController::class, 'storeDataset']);
        Route::get('/projects/{project}/evaluation/runs', [EvaluationController::class, 'runs']);
        Route::post('/projects/{project}/evaluation/datasets/{dataset}/run', [EvaluationController::class, 'run']);

        // Export / Import
        Route::post('/projects/{project}/export', [ProjectTransferController::class, 'export']);
        Route::post('/projects/import', [ProjectTransferController::class, 'import']);
        Route::get('/exports/{file}', [ProjectTransferController::class, 'download']);

        // Queue
        Route::get('/system/queue', [QueueController::class, 'index']);
        Route::middleware('admin')->group(function () {
            Route::post('/system/queue/pause', [QueueController::class, 'pause']);
            Route::post('/system/queue/resume', [QueueController::class, 'resume']);
            Route::post('/system/queue/{id}/retry', [QueueController::class, 'retry']);
            Route::post('/system/queue/{id}/forget', [QueueController::class, 'forget']);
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
