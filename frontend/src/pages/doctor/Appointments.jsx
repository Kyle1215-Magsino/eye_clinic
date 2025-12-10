import React, { useEffect, useState } from 'react';
import Card from '../../components/Card';
import Loading from '../../components/Loading';
import Input from '../../components/Input';
import Modal from '../../components/Modal';
import Button from '../../components/Button';
import DataTable from '../../components/DataTable';
import { 
  CalendarIcon, 
  ClockIcon, 
  MagnifyingGlassIcon,
  FunnelIcon,
  CheckCircleIcon,
  XCircleIcon,
  CalendarDaysIcon
} from '@heroicons/react/24/outline';
import { doctorAPI } from '../../api';
import toast from 'react-hot-toast';

export default function DoctorAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [rescheduleData, setRescheduleData] = useState({
    appointment_date: '',
    start_time: '',
    end_time: ''
  });

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    try {
      const response = await doctorAPI.getAppointments();
      setAppointments(response.data.data || response.data || []);
    } catch (error) {
      console.error('Appointments error:', error);
      toast.error('Failed to load appointments');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (id, status) => {
    try {
      await doctorAPI.updateAppointmentStatus(id, { status });
      toast.success('Appointment status updated');
      fetchAppointments();
    } catch (error) {
      console.error('Status update error:', error);
      toast.error('Failed to update status');
    }
  };

  const handleReschedule = (appointment) => {
    setSelectedAppointment(appointment);
    setRescheduleData({
      appointment_date: appointment.appointment_date,
      start_time: appointment.start_time,
      end_time: appointment.end_time
    });
    setShowRescheduleModal(true);
  };

  const handleRescheduleSubmit = async (e) => {
    e.preventDefault();
    try {
      await doctorAPI.rescheduleAppointment(selectedAppointment.id, rescheduleData);
      toast.success('Appointment rescheduled successfully. Client has been notified.');
      setShowRescheduleModal(false);
      fetchAppointments();
    } catch (error) {
      console.error('Reschedule error:', error);
      toast.error(error.response?.data?.message || 'Failed to reschedule appointment');
    }
  };

  const handleReschedule = (appointment) => {
    setSelectedAppointment(appointment);
    setRescheduleData({
      appointment_date: appointment.appointment_date,
      start_time: appointment.start_time,
      end_time: appointment.end_time
    });
    setShowRescheduleModal(true);
  };

  const handleRescheduleSubmit = async (e) => {
    e.preventDefault();
    try {
      await doctorAPI.rescheduleAppointment(selectedAppointment.id, rescheduleData);
      toast.success('Appointment rescheduled successfully. Client has been notified.');
      setShowRescheduleModal(false);
      fetchAppointments();
    } catch (error) {
      console.error('Reschedule error:', error);
      toast.error(error.response?.data?.message || 'Failed to reschedule appointment');
    }
  };

  const filteredAppointments = appointments.filter(appointment => {
    const matchesSearch = appointment.client?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         appointment.reason?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || appointment.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const stats = [
    { label: 'Total', count: appointments.length, color: 'bg-[#3498DB]' },
    { label: 'Approved', count: appointments.filter(a => a.status === 'approved').length, color: 'bg-green-500' },
    { label: 'Pending', count: appointments.filter(a => a.status === 'pending').length, color: 'bg-yellow-500' },
    { label: 'Completed', count: appointments.filter(a => a.status === 'completed').length, color: 'bg-purple-500' },
  ];

  if (loading) return <Loading />;

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="mb-6 animate-fade-in-down">
        <h1 className="text-3xl font-bold bg-gradient-to-r from-[#2C3E50] to-[#1ABC9C] bg-clip-text text-transparent">My Appointments</h1>
        <p className="text-gray-600 mt-1">View your appointment schedule and update appointment status</p>
        <div className="mt-2 p-3 bg-blue-50 border-l-4 border-blue-500 rounded">
          <p className="text-sm text-blue-700">
            <strong>Note:</strong> Appointment scheduling is managed by staff. You can view and update appointment status only.
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        {stats.map((stat, index) => (
          <Card key={index} className="animate-scale-in" style={{ animationDelay: `${index * 50}ms` }}>
            <div className="flex items-center gap-3">
              <div className={`${stat.color} p-3 rounded-xl`}>
                <CalendarIcon className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-600">{stat.label}</p>
                <p className="text-2xl font-bold text-gray-900">{stat.count}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Search and Filters */}
      <Card className="mb-6 animate-fade-in-up animate-delay-200">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <Input
                type="text"
                placeholder="Search by patient name or reason..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <div className="relative">
              <FunnelIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300"
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
                <option value="declined">Declined</option>
              </select>
            </div>
          </div>
        </div>
      </Card>

      {/* Appointments DataTable */}
      <DataTable
        columns={[
          {
            name: 'Patient',
            selector: row => row.client?.name,
            sortable: true,
            searchable: true,
            cell: (row) => (
              <div>
                <div className="font-medium text-gray-900">{row.client?.name || 'Unknown Patient'}</div>
                <div className="text-sm text-gray-500">{row.client?.email || 'No email'}</div>
              </div>
            )
          },
          {
            name: 'Date',
            selector: row => row.appointment_date,
            sortable: true,
            cell: (row) => (
              <div className="flex items-center gap-2">
                <CalendarIcon className="h-4 w-4 text-[#1ABC9C]" />
                <span>{row.appointment_date || 'No date set'}</span>
              </div>
            )
          },
          {
            name: 'Time',
            selector: row => row.start_time,
            sortable: true,
            cell: (row) => (
              <div className="flex items-center gap-2">
                <ClockIcon className="h-4 w-4 text-cyan-500" />
                <span>{row.start_time && row.end_time ? `${row.start_time} - ${row.end_time}` : 'No time set'}</span>
              </div>
            )
          },
          {
            name: 'Reason',
            selector: row => row.reason,
            searchable: true,
            cell: (row) => (
              <div className="max-w-xs">
                <p className="text-sm text-gray-600 truncate">{row.reason || 'No reason specified'}</p>
              </div>
            )
          },
          {
            name: 'Status',
            selector: row => row.status,
            sortable: true,
            cell: (row) => (
              <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                row.status === 'approved' ? 'bg-green-100 text-green-700' :
                row.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                row.status === 'completed' ? 'bg-purple-100 text-purple-700' :
                row.status === 'declined' ? 'bg-red-100 text-red-700' :
                'bg-gray-100 text-gray-700'
              }`}>
                {row.status.toUpperCase()}
              </span>
            )
          },
          {
            name: 'Actions',
            cell: (row) => (
              <div className="flex flex-col gap-1">
                {row.status === 'pending' && (
                  <div className="flex gap-1">
                    <button
                      onClick={() => handleStatusUpdate(row.id, 'approved')}
                      className="px-3 py-1 text-xs bg-green-500 text-white rounded hover:bg-green-600 transition-colors flex items-center gap-1"
                      title="Approve"
                    >
                      <CheckCircleIcon className="h-3 w-3" />
                      Approve
                    </button>
                    <button
                      onClick={() => handleStatusUpdate(row.id, 'declined')}
                      className="px-3 py-1 text-xs bg-red-500 text-white rounded hover:bg-red-600 transition-colors flex items-center gap-1"
                      title="Decline"
                    >
                      <XCircleIcon className="h-3 w-3" />
                      Decline
                    </button>
                  </div>
                )}
                {row.status === 'approved' && (
                  <button
                    onClick={() => handleStatusUpdate(row.id, 'completed')}
                    className="px-3 py-1 text-xs bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors flex items-center gap-1"
                    title="Mark as Completed"
                  >
                    <CheckCircleIcon className="h-3 w-3" />
                    Complete
                  </button>
                )}
                {(row.status === 'completed' || row.status === 'cancelled' || row.status === 'declined') && (
                  <span className="text-xs text-gray-500">No actions</span>
                )}
              </div>
            )
          }
        ]}
        data={filteredAppointments}
        loading={loading}
        searchPlaceholder="Search appointments by patient name or reason..."
        pageSize={10}
        className="animate-fade-in-up"
      />
    </div>
  );
}
