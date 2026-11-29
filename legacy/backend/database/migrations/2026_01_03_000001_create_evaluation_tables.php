<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('evaluation_datasets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('project_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('language', 5)->default('fa');
            $table->timestamps();
        });

        Schema::create('evaluation_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('dataset_id')->constrained('evaluation_datasets')->cascadeOnDelete();
            $table->text('question');
            $table->text('expected_answer')->nullable();
            // reference identifiers used to score retrieval
            $table->unsignedBigInteger('expected_document_id')->nullable();
            $table->unsignedInteger('expected_chunk_index')->nullable();
            $table->string('topic')->nullable();
            $table->timestamps();
        });

        Schema::create('evaluation_runs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('dataset_id')->constrained('evaluation_datasets')->cascadeOnDelete();
            $table->foreignId('project_id')->constrained()->cascadeOnDelete();
            $table->string('embedding_model')->nullable();
            $table->unsignedInteger('top_k');
            $table->decimal('recall_at_k', 8, 4)->nullable();
            $table->decimal('precision_at_k', 8, 4)->nullable();
            $table->decimal('mrr', 8, 4)->nullable();
            $table->decimal('hit_rate', 8, 4)->nullable();
            $table->unsignedInteger('avg_latency_ms')->nullable();
            $table->json('details')->nullable(); // per-item results
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('evaluation_runs');
        Schema::dropIfExists('evaluation_items');
        Schema::dropIfExists('evaluation_datasets');
    }
};
