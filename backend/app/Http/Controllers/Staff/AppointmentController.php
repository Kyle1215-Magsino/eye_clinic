<?php

namespace App\Http\Controllers\Staff;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\User;
use App\Models\Notification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class AppointmentController extends Controller
{
    /**
     * Display a listing of appointments.
     */
    public function index(Request $request)
    {
        $query = Appointment::with(['client', 'doctor']);

        // Filter by status
        if ($request->has('status') && $request->status !== 'all') {
            $query->where('status', $request->status);
        }

        // Filter by doctor
        if ($request->has('doctor_id') && $request->doctor_id) {
            $query->where('doctor_id', $request->doctor_id);
        }

        // Filter by date range
        if ($request->has('start_date') && $request->start_date) {
            $query->whereDate('appointment_date', '>=', $request->start_date);
        }
        if ($request->has('end_date') && $request->end_date) {
            $query->whereDate('appointment_date', '<=', $request->end_date);
        }

        // Search by patient name or email
        if ($request->has('search') && $request->search) {
            $search = $request->search;
            $query->whereHas('client', function($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%");
            });
        }

        $appointments = $query->orderBy('appointment_date', 'desc')
                             ->paginate($request->get('per_page', 15));

        return response()->json($appointments);
    }

    /**
     * Store a newly created appointment.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'client_id' => 'required|exists:users,id',
            'doctor_id' => 'required|exists:users,id',
            'appointment_date' => 'required|date|after_or_equal:today',
            'start_time' => 'required|date_format:H:i',
            'end_time' => 'required|date_format:H:i|after:start_time',
        ]);

        // Check if doctor is available
        $conflictingAppointment = Appointment::where('doctor_id', $validated['doctor_id'])
            ->where('appointment_date', $validated['appointment_date'])
            ->where('status', '!=', 'cancelled')
            ->where('status', '!=', 'declined')
            ->where(function ($query) use ($validated) {
                $query->whereBetween('start_time', [$validated['start_time'], $validated['end_time']])
                    ->orWhereBetween('end_time', [$validated['start_time'], $validated['end_time']])
                    ->orWhere(function ($q) use ($validated) {
                        $q->where('start_time', '<=', $validated['start_time'])
                          ->where('end_time', '>=', $validated['end_time']);
                    });
            })
            ->exists();

        if ($conflictingAppointment) {
            return response()->json([
                'message' => 'This time slot is already booked. Please choose another time.'
            ], 422);
        }

        $validated['staff_id'] = $request->user()->id;
        $validated['status'] = 'approved'; // Staff can directly approve appointments

        $appointment = Appointment::create($validated);

        // Create notification for patient
        Notification::create([
            'user_id' => $validated['client_id'],
            'type' => 'appointment_created',
            'title' => 'Appointment Scheduled',
            'message' => 'Your appointment has been scheduled for ' . date('F j, Y', strtotime($validated['appointment_date'])),
            'data' => json_encode(['appointment_id' => $appointment->id]),
        ]);

        // Create notification for doctor
        Notification::create([
            'user_id' => $validated['doctor_id'],
            'type' => 'appointment_created',
            'title' => 'New Appointment',
            'message' => 'A new appointment has been scheduled for ' . date('F j, Y', strtotime($validated['appointment_date'])),
            'data' => json_encode(['appointment_id' => $appointment->id]),
        ]);

        return response()->json([
            'message' => 'Appointment created successfully',
            'appointment' => $appointment->load(['client', 'doctor'])
        ], 201);
    }

    /**
     * Display the specified appointment.
     */
    public function show(Appointment $appointment)
    {
        return response()->json($appointment->load(['client', 'doctor', 'staff', 'prescription']));
    }

    /**
     * Update the specified appointment.
     */
    public function update(Request $request, Appointment $appointment)
    {
        $validated = $request->validate([
            'doctor_id' => 'sometimes|required|exists:users,id',
            'appointment_date' => 'sometimes|required|date|after_or_equal:today',
            'start_time' => 'sometimes|required|date_format:H:i',
            'end_time' => 'sometimes|required|date_format:H:i|after:start_time',
        ]);

        // Check for conflicts if time/date/doctor changed
        if (isset($validated['doctor_id']) || isset($validated['appointment_date']) || 
            isset($validated['start_time']) || isset($validated['end_time'])) {
            
            $doctorId = $validated['doctor_id'] ?? $appointment->doctor_id;
            $appointmentDate = $validated['appointment_date'] ?? $appointment->appointment_date;
            $startTime = $validated['start_time'] ?? $appointment->start_time;
            $endTime = $validated['end_time'] ?? $appointment->end_time;

            $conflictingAppointment = Appointment::where('doctor_id', $doctorId)
                ->where('id', '!=', $appointment->id)
                ->where('appointment_date', $appointmentDate)
                ->where('status', '!=', 'cancelled')
                ->where('status', '!=', 'declined')
                ->where(function ($query) use ($startTime, $endTime) {
                    $query->whereBetween('start_time', [$startTime, $endTime])
                        ->orWhereBetween('end_time', [$startTime, $endTime])
                        ->orWhere(function ($q) use ($startTime, $endTime) {
                            $q->where('start_time', '<=', $startTime)
                              ->where('end_time', '>=', $endTime);
                        });
                })
                ->exists();

            if ($conflictingAppointment) {
                return response()->json([
                    'message' => 'This time slot is already booked. Please choose another time.'
                ], 422);
            }
        }

        $appointment->update($validated);

        // Create notification for patient
        Notification::create([
            'user_id' => $appointment->client_id,
            'type' => 'appointment_updated',
            'title' => 'Appointment Updated',
            'message' => 'Your appointment has been updated',
            'data' => json_encode(['appointment_id' => $appointment->id]),
        ]);

        return response()->json([
            'message' => 'Appointment updated successfully',
            'appointment' => $appointment->load(['client', 'doctor'])
        ]);
    }

    /**
     * Update appointment status.
     */
    public function updateStatus(Request $request, Appointment $appointment)
    {
        $validated = $request->validate([
            'status' => ['required', Rule::in(['pending', 'approved', 'declined', 'completed', 'cancelled'])],
        ]);

        $appointment->update(['status' => $validated['status']]);

        // Create notification for patient
        $statusMessages = [
            'approved' => 'Your appointment has been approved',
            'declined' => 'Your appointment has been declined',
            'completed' => 'Your appointment has been completed',
            'cancelled' => 'Your appointment has been cancelled',
        ];

        if (isset($statusMessages[$validated['status']])) {
            Notification::create([
                'user_id' => $appointment->client_id,
                'type' => 'appointment_' . $validated['status'],
                'title' => 'Appointment Status Update',
                'message' => $statusMessages[$validated['status']],
                'data' => json_encode(['appointment_id' => $appointment->id]),
            ]);
        }

        return response()->json([
            'message' => 'Appointment status updated successfully',
            'appointment' => $appointment
        ]);
    }

    /**
     * Delete the specified appointment.
     */
    public function destroy(Appointment $appointment)
    {
        // Create notification for patient
        Notification::create([
            'user_id' => $appointment->client_id,
            'type' => 'appointment_deleted',
            'title' => 'Appointment Cancelled',
            'message' => 'Your appointment has been cancelled',
            'data' => json_encode(['appointment_id' => $appointment->id]),
        ]);

        $appointment->delete();

        return response()->json([
            'message' => 'Appointment deleted successfully'
        ]);
    }

    /**
     * Get available doctors.
     */
    public function getDoctors(Request $request)
    {
        $doctors = User::where('role', 'doctor')
            ->where('is_active', true)
            ->select('id', 'name', 'email', 'phone')
            ->get();

        return response()->json($doctors);
    }

    /**
     * Get patients list.
     */
    public function getPatients(Request $request)
    {
        $search = $request->get('search', '');

        $patients = User::where('role', 'client')
            ->where(function($query) use ($search) {
                if ($search) {
                    $query->where('name', 'like', "%{$search}%")
                          ->orWhere('email', 'like', "%{$search}%");
                }
            })
            ->select('id', 'name', 'email', 'phone')
            ->limit(20)
            ->get();

        return response()->json($patients);
    }
}
