import React, { useState, useEffect } from 'react';
import { 
  CalendarIcon, 
  UserGroupIcon, 
  ClockIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline';
import api from '../../api/axios';
import Loading from '../../components/Loading';
import toast from 'react-hot-toast';

export default function StaffDashboard() {
  const [stats, setStats] = useState(null);
  const [recentAppointments, setRecentAppointments] = useState([]);
  const [upcomingAppointments, setUpcomingAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await api.get('/api/staff/dashboard/stats');
      setStats(response.data.stats);
      setRecentAppointments(response.data.recent_appointments);
      setUpcomingAppointments(response.data.upcoming_appointments);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <Loading />;

  const statCards = [
    {
      name: 'Total Appointments',
      value: stats?.total_appointments || 0,
      icon: CalendarIcon,
      color: 'bg-blue-500',
    },
    {
      name: 'Pending Appointments',
      value: stats?.pending_appointments || 0,
      icon: ClockIcon,
      color: 'bg-yellow-500',
    },
    {
      name: 'Approved Appointments',
      value: stats?.approved_appointments || 0,
      icon: CheckCircleIcon,
      color: 'bg-green-500',
    },
    {
      name: 'Today\'s Appointments',
      value: stats?.today_appointments || 0,
      icon: CalendarIcon,
      color: 'bg-purple-500',
    },
    {
      name: 'Total Doctors',
      value: stats?.total_doctors || 0,
      icon: UserGroupIcon,
      color: 'bg-indigo-500',
    },
    {
      name: 'Total Patients',
      value: stats?.total_patients || 0,
      icon: UserGroupIcon,
      color: 'bg-pink-500',
    },
  ];

  const getStatusBadgeClass = (status) => {
    const classes = {
      pending: 'bg-yellow-100 text-yellow-800',
      approved: 'bg-green-100 text-green-800',
      declined: 'bg-red-100 text-red-800',
      completed: 'bg-blue-100 text-blue-800',
      cancelled: 'bg-gray-100 text-gray-800',
    };
    return classes[status] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="animate-fade-in-up">
        <h1 className="text-3xl font-bold text-gray-900">Staff Dashboard</h1>
        <p className="mt-2 text-gray-600">Manage patient appointments and schedules</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {statCards.map((stat, index) => (
          <div 
            key={stat.name} 
            className="bg-white rounded-xl shadow-sm p-6 hover-lift animate-fade-in-up"
            style={{ animationDelay: `${index * 100}ms` }}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">{stat.name}</p>
                <p className="mt-2 text-3xl font-bold text-gray-900">{stat.value}</p>
              </div>
              <div className={`${stat.color} p-3 rounded-lg transform hover:scale-110 transition-transform duration-300`}>
                <stat.icon className="w-8 h-8 text-white" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Appointments */}
        <div className="bg-white rounded-xl shadow-sm p-6 hover-lift animate-fade-in-up animate-delay-300">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Recent Appointments</h2>
          <div className="space-y-4">
            {recentAppointments.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No recent appointments</p>
            ) : (
              recentAppointments.map((appointment, index) => (
                <div 
                  key={appointment.id} 
                  className="border-l-4 border-[#1ABC9C] pl-4 py-2 hover:bg-gray-50 transition-all duration-300 rounded-r-lg animate-slide-in-left"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-medium text-gray-900">{appointment.client?.name}</p>
                      <p className="text-sm text-gray-600">Dr. {appointment.doctor?.name}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(appointment.appointment_date).toLocaleDateString()}
                      </p>
                    </div>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusBadgeClass(appointment.status)} transition-all duration-300`}>
                      {appointment.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Upcoming Appointments */}
        <div className="bg-white rounded-xl shadow-sm p-6 hover-lift animate-fade-in-up animate-delay-400">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Upcoming Appointments</h2>
          <div className="space-y-4">
            {upcomingAppointments.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No upcoming appointments</p>
            ) : (
              upcomingAppointments.map((appointment, index) => (
                <div 
                  key={appointment.id} 
                  className="border-l-4 border-blue-500 pl-4 py-2 hover:bg-gray-50 transition-all duration-300 rounded-r-lg animate-slide-in-right"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-medium text-gray-900">{appointment.client?.name}</p>
                      <p className="text-sm text-gray-600">Dr. {appointment.doctor?.name}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(appointment.appointment_date).toLocaleDateString()} at {appointment.start_time}
                      </p>
                    </div>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusBadgeClass(appointment.status)} transition-all duration-300`}>
                      {appointment.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
