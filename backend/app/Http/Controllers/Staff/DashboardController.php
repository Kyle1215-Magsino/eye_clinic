<?php

namespace App\Http\Controllers\Staff;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function index(Request $request)
    {
        $stats = [
            'total_appointments' => Appointment::count(),
            'pending_appointments' => Appointment::where('status', 'pending')->count(),
            'approved_appointments' => Appointment::where('status', 'approved')->count(),
            'today_appointments' => Appointment::whereDate('appointment_date', today())->count(),
            'total_doctors' => User::where('role', 'doctor')->where('is_active', true)->count(),
            'total_patients' => User::where('role', 'client')->count(),
        ];

        $recent_appointments = Appointment::with(['client', 'doctor'])
            ->orderBy('created_at', 'desc')
            ->take(10)
            ->get();

        $upcoming_appointments = Appointment::with(['client', 'doctor'])
            ->where('appointment_date', '>=', now())
            ->orderBy('appointment_date', 'asc')
            ->take(10)
            ->get();

        return response()->json([
            'stats' => $stats,
            'recent_appointments' => $recent_appointments,
            'upcoming_appointments' => $upcoming_appointments,
        ]);
    }
}
