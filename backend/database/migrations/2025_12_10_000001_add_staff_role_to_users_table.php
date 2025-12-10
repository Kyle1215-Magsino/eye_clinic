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
        // Change the role enum to include 'staff'
        DB::statement("ALTER TABLE users MODIFY COLUMN role ENUM('admin', 'doctor', 'client', 'staff') DEFAULT 'client'");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Remove 'staff' from the role enum
        DB::statement("ALTER TABLE users MODIFY COLUMN role ENUM('admin', 'doctor', 'client') DEFAULT 'client'");
    }
};
