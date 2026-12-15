<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * Adds the optional start of the validity window. Existing rows keep
     * `starts_at = null`, which means the entitlement is valid from the
     * moment it was granted (backwards compatible with the previous
     * expires_at-only semantics).
     */
    public function up(): void
    {
        Schema::table('entitlements', function (Blueprint $table) {
            $table->timestamp('starts_at')->nullable()->after('granted_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('entitlements', function (Blueprint $table) {
            $table->dropColumn('starts_at');
        });
    }
};
