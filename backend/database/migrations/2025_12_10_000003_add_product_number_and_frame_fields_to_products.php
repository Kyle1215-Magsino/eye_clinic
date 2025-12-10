<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // First add the column as nullable
        Schema::table('products', function (Blueprint $table) {
            $table->string('product_number')->nullable()->after('id');
            $table->enum('frame_type', ['full_rim', 'semi_rimless', 'rimless', 'none'])->nullable()->after('category');
            $table->string('frame_shape')->nullable()->after('frame_type');
            $table->string('lens_type')->nullable()->after('frame_shape');
        });

        // Generate product numbers for existing products
        $products = DB::table('products')->get();
        foreach ($products as $index => $product) {
            $productNumber = 'PRD-' . str_pad($product->id, 6, '0', STR_PAD_LEFT);
            DB::table('products')
                ->where('id', $product->id)
                ->update(['product_number' => $productNumber]);
        }

        // Now make product_number unique
        Schema::table('products', function (Blueprint $table) {
            $table->unique('product_number');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->dropColumn(['product_number', 'frame_type', 'frame_shape', 'lens_type']);
        });
    }
};
