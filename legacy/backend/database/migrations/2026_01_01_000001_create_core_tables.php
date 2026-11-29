<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('role', 20)->default('viewer')->index(); // super_admin|admin|developer|viewer
            $table->boolean('is_active')->default(true);
            $table->string('display_name')->nullable();
        });

        Schema::create('projects', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->text('description')->nullable();
            $table->boolean('is_active')->default(true);
            $table->json('settings')->nullable(); // per-project overrides (rag, chunking, provider, models)
            $table->string('qdrant_collection')->nullable(); // assigned at first indexing
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('providers', function (Blueprint $table) {
            $table->id();
            $table->string('name');           // human label
            $table->string('driver', 40);     // openai_compatible | anthropic | gemini | pasta_cloud
            $table->string('base_url');
            $table->text('api_key');          // encrypted at rest
            $table->string('default_model')->nullable();
            $table->string('embedding_model')->nullable();
            $table->boolean('enabled')->default(true);
            $table->boolean('is_default')->default(false);
            $table->timestamp('last_tested_at')->nullable();
            $table->string('last_test_status', 20)->nullable(); // ok|error
            $table->timestamps();
        });

        Schema::create('settings', function (Blueprint $table) {
            $table->id();
            $table->string('key')->unique();
            $table->string('category', 40)->index(); // resources|chunking|rag|embedding|network|processing
            $table->string('type', 20);              // int|bool|string|json
            $table->text('value');
            $table->text('default_value');
            $table->text('constraints')->nullable(); // json: min,max,options
            $table->timestamps();
        });

        Schema::create('setting_history', function (Blueprint $table) {
            $table->id();
            $table->foreignId('setting_id')->constrained()->cascadeOnDelete();
            $table->text('old_value')->nullable();
            $table->text('new_value')->nullable();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('documents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('project_id')->constrained()->cascadeOnDelete();
            $table->string('original_name');
            $table->string('disk_path');            // storage path, never exposed raw
            $table->string('mime_type', 100);
            $table->string('file_ext', 20);
            $table->unsignedBigInteger('file_size');
            $table->string('sha256', 64)->index();
            $table->string('status', 30)->default('uploaded'); // uploaded|processing|indexed|failed
            $table->unsignedInteger('version')->default(1);
            $table->unsignedInteger('page_count')->nullable();
            $table->unsignedInteger('chunk_count')->nullable();
            $table->json('error')->nullable();
            $table->json('tags')->nullable();
            $table->timestamps();
            $table->softDeletes();
            $table->index(['project_id', 'status']);
        });

        Schema::create('document_chunks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('document_id')->constrained()->cascadeOnDelete();
            $table->foreignId('project_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('chunk_index');
            $table->text('text');
            $table->json('metadata')->nullable(); // page_number, sheet_name, row_number…
            $table->string('embedding_model')->nullable();
            $table->boolean('embedded')->default(false);
            $table->timestamps();
            $table->index(['project_id', 'document_id']);
        });

        Schema::create('activity_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('project_id')->nullable()->constrained()->nullOnDelete();
            $table->string('action', 80)->index();
            $table->string('entity_type', 60)->nullable();
            $table->unsignedBigInteger('entity_id')->nullable();
            $table->string('status', 20)->default('ok');
            $table->json('context')->nullable(); // no secrets stored here
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('activity_logs');
        Schema::dropIfExists('document_chunks');
        Schema::dropIfExists('documents');
        Schema::dropIfExists('setting_history');
        Schema::dropIfExists('settings');
        Schema::dropIfExists('providers');
        Schema::dropIfExists('projects');
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['role', 'is_active', 'display_name']);
        });
    }
};
