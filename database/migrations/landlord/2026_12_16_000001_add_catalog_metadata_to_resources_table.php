<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Additive catalog metadata for resources: kind, category and tags.
     */
    public function up(): void
    {
        Schema::table('resources', function (Blueprint $table) {
            $table->string('kind')->nullable()->default('otro');
            $table->string('category')->nullable();
            $table->json('tags')->nullable();
            $table->index('kind');
            $table->index('category');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('resources', function (Blueprint $table) {
            $table->dropIndex(['kind']);
            $table->dropIndex(['category']);
            $table->dropColumn(['kind', 'category', 'tags']);
        });
    }
};
