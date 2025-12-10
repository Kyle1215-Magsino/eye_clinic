<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

class StaffSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        User::create([
            'name' => 'Staff Member',
            'email' => 'staff@eyeclinic.com',
            'password' => Hash::make('password'),
            'role' => 'staff',
            'phone' => '1234567890',
            'address' => 'Eye Clinic Office',
            'date_of_birth' => '1990-01-01',
            'is_active' => true,
        ]);

        echo "Staff account created successfully!\n";
        echo "Email: staff@eyeclinic.com\n";
        echo "Password: password\n";
    }
}
