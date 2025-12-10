<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('order_items', function (Blueprint $table) {
            $table->string('selected_frame_type')->nullable()->after('quantity');
            $table->string('selected_frame_shape')->nullable()->after('selected_frame_type');
            $table->string('selected_lens_type')->nullable()->after('selected_frame_shape');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('order_items', function (Blueprint $table) {
            $table->dropColumn(['selected_frame_type', 'selected_frame_shape', 'selected_lens_type']);
        });
    }
};
