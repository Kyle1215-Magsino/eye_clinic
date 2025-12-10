import React, { useState, useEffect } from 'react';
import { 
  PlusIcon, 
  MagnifyingGlassIcon,
  CalendarIcon,
  FunnelIcon,
  PencilIcon,
  TrashIcon,
  EyeIcon
} from '@heroicons/react/24/outline';
import api from '../../api/axios';
import Loading from '../../components/Loading';
import Button from '../../components/Button';
import Modal from '../../components/Modal';
import Input from '../../components/Input';
import DataTable from '../../components/DataTable';
import toast from 'react-hot-toast';

export default function StaffAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [filters, setFilters] = useState({
    status: 'all',
    doctor_id: '',
    search: '',
    start_date: '',
    end_date: '',
  });
  const [formData, setFormData] = useState({
    client_id: '',
    doctor_id: '',
    appointment_date: '',
    start_time: '',
    end_time: '',
  });
  const [errors, setErrors] = useState({});
  const [submitLoading, setSubmitLoading] = useState(false);

  useEffect(() => {
    fetchAppointments();
    fetchDoctors();
  }, [filters]);

  const fetchAppointments = async () => {
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });
      const response = await api.get(`/api/staff/appointments?${params}`);
      setAppointments(response.data.data);
    } catch (error) {
      console.error('Error fetching appointments:', error);
      toast.error('Failed to load appointments');
    } finally {
      setLoading(false);
    }
  };

  const fetchDoctors = async () => {
    try {
      const response = await api.get('/api/staff/doctors');
      setDoctors(response.data);
    } catch (error) {
      console.error('Error fetching doctors:', error);
    }
  };

  const searchPatients = async (search) => {
    if (search.length < 2) {
      setPatients([]);
      return;
    }
    try {
      const response = await api.get(`/api/staff/patients?search=${search}`);
      setPatients(response.data);
    } catch (error) {
      console.error('Error searching patients:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setSubmitLoading(true);

    try {
      if (selectedAppointment) {
        await api.put(`/api/staff/appointments/${selectedAppointment.id}`, formData);
        toast.success('Appointment updated successfully');
      } else {
        await api.post('/api/staff/appointments', formData);
        toast.success('Appointment created successfully');
      }
      setShowModal(false);
      resetForm();
      fetchAppointments();
    } catch (error) {
      if (error.response?.data?.errors) {
        setErrors(error.response.data.errors);
      } else {
        toast.error(error.response?.data?.message || 'Failed to save appointment');
      }
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleUpdateStatus = async (appointmentId, status) => {
    try {
      await api.patch(`/api/staff/appointments/${appointmentId}/status`, { status });
      toast.success('Appointment status updated');
      fetchAppointments();
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const handleDelete = async (appointmentId) => {
    if (!confirm('Are you sure you want to delete this appointment?')) return;

    try {
      await api.delete(`/api/staff/appointments/${appointmentId}`);
      toast.success('Appointment deleted successfully');
      fetchAppointments();
    } catch (error) {
      toast.error('Failed to delete appointment');
    }
  };

  const openEditModal = (appointment) => {
    setSelectedAppointment(appointment);
    setFormData({
      client_id: appointment.client_id,
      doctor_id: appointment.doctor_id,
      appointment_date: appointment.appointment_date.split('T')[0],
      start_time: appointment.start_time,
      end_time: appointment.end_time,
    });
    setShowModal(true);
  };

  const openDetailsModal = async (appointment) => {
    try {
      const response = await api.get(`/api/staff/appointments/${appointment.id}`);
      setSelectedAppointment(response.data);
      setShowDetailsModal(true);
    } catch (error) {
      toast.error('Failed to load appointment details');
    }
  };

  const resetForm = () => {
    setFormData({
      client_id: '',
      doctor_id: '',
      appointment_date: '',
      start_time: '',
      end_time: '',
    });
    setSelectedAppointment(null);
    setErrors({});
  };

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

  if (loading) return <Loading />;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex justify-between items-center animate-fade-in-up">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Appointments</h1>
          <p className="mt-2 text-gray-600">Manage patient appointments</p>
        </div>
        <Button
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          icon={PlusIcon}
          className="hover-scale"
        >
          New Appointment
        </Button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm p-6 hover-lift animate-fade-in-up animate-delay-100">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Input
            label="Search Patient"
            type="text"
            placeholder="Search by name or email"
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            icon={MagnifyingGlassIcon}
          />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1ABC9C] focus:border-transparent"
            >
              <option value="all">All</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="declined">Declined</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Doctor</label>
            <select
              value={filters.doctor_id}
              onChange={(e) => setFilters({ ...filters, doctor_id: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1ABC9C] focus:border-transparent"
            >
              <option value="">All Doctors</option>
              {doctors.map((doctor) => (
                <option key={doctor.id} value={doctor.id}>
                  {doctor.name}
                </option>
              ))}
            </select>
          </div>
          <Input
            label="Date From"
            type="date"
            value={filters.start_date}
            onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
          />
        </div>
      </div>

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
                <div className="text-sm font-medium text-gray-900">{row.client?.name}</div>
                <div className="text-sm text-gray-500">{row.client?.email}</div>
              </div>
            )
          },
          {
            name: 'Doctor',
            selector: row => row.doctor?.name,
            sortable: true,
            searchable: true,
            cell: (row) => (
              <div className="text-sm text-gray-900">Dr. {row.doctor?.name}</div>
            )
          },
          {
            name: 'Date & Time',
            selector: row => row.appointment_date,
            sortable: true,
            cell: (row) => (
              <div>
                <div className="text-sm text-gray-900">
                  {new Date(row.appointment_date).toLocaleDateString()}
                </div>
                <div className="text-sm text-gray-500">
                  {row.start_time} - {row.end_time}
                </div>
              </div>
            )
          },
          {
            name: 'Status',
            selector: row => row.status,
            sortable: true,
            cell: (row) => (
              <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusBadgeClass(row.status)}`}>
                {row.status}
              </span>
            )
          },
          {
            name: 'Actions',
            cell: (row) => (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => openDetailsModal(row)}
                  className="text-blue-600 hover:text-blue-900 transform hover:scale-110 transition-all duration-300"
                  title="View Details"
                >
                  <EyeIcon className="w-5 h-5" />
                </button>
                <button
                  onClick={() => openEditModal(row)}
                  className="text-indigo-600 hover:text-indigo-900 transform hover:scale-110 transition-all duration-300"
                  title="Edit"
                >
                  <PencilIcon className="w-5 h-5" />
                </button>
                <button
                  onClick={() => handleDelete(row.id)}
                  className="text-red-600 hover:text-red-900 transform hover:scale-110 transition-all duration-300"
                  title="Delete"
                >
                  <TrashIcon className="w-5 h-5" />
                </button>
              </div>
            )
          }
        ]}
        data={appointments}
        loading={loading}
        searchPlaceholder="Search appointments..."
        pageSize={10}
        className="hover-lift animate-fade-in-up animate-delay-200"
      />

      {/* Create/Edit Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          resetForm();
        }}
        title={selectedAppointment ? 'Edit Appointment' : 'New Appointment'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="animate-fade-in-up">
            <label className="block text-sm font-medium text-gray-700 mb-2">Patient *</label>
            <input
              type="text"
              placeholder="Search patient by name or email"
              onChange={(e) => searchPatients(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1ABC9C] focus:border-transparent transition-all duration-300 mb-2"
            />
            {patients.length > 0 && (
              <div className="border border-gray-300 rounded-lg max-h-40 overflow-y-auto animate-fade-in-up">
                {patients.map((patient) => (
                  <button
                    key={patient.id}
                    type="button"
                    onClick={() => {
                      setFormData({ ...formData, client_id: patient.id });
                      setPatients([]);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-gray-100 transition-colors duration-300"
                  >
                    <div className="text-sm font-medium">{patient.name}</div>
                    <div className="text-xs text-gray-500">{patient.email}</div>
                  </button>
                ))}
              </div>
            )}
            {formData.client_id && (
              <p className="text-sm text-green-600 mt-2 animate-fade-in">✓ Patient selected</p>
            )}
            {errors.client_id && <p className="text-sm text-red-600 mt-1">{errors.client_id[0]}</p>}
          </div>

          <div className="animate-fade-in-up animate-delay-100">
            <label className="block text-sm font-medium text-gray-700 mb-2">Doctor *</label>
            <select
              value={formData.doctor_id}
              onChange={(e) => setFormData({ ...formData, doctor_id: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1ABC9C] focus:border-transparent transition-all duration-300"
              required
            >
              <option value="">Select a doctor</option>
              {doctors.map((doctor) => (
                <option key={doctor.id} value={doctor.id}>
                  Dr. {doctor.name}
                </option>
              ))}
            </select>
            {errors.doctor_id && <p className="text-sm text-red-600 mt-1">{errors.doctor_id[0]}</p>}
          </div>

          <div className="animate-fade-in-up animate-delay-200">
            <Input
              label="Appointment Date *"
              type="date"
              value={formData.appointment_date}
              onChange={(e) => setFormData({ ...formData, appointment_date: e.target.value })}
              error={errors.appointment_date?.[0]}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4 animate-fade-in-up animate-delay-300">
            <Input
              label="Start Time *"
              type="time"
              value={formData.start_time}
              onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
              error={errors.start_time?.[0]}
              required
            />
            <Input
              label="End Time *"
              type="time"
              value={formData.end_time}
              onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
              error={errors.end_time?.[0]}
              required
            />
          </div>

          <div className="flex justify-end space-x-3 animate-fade-in-up animate-delay-400">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setShowModal(false);
                resetForm();
              }}
              className="hover-scale"
            >
              Cancel
            </Button>
            <Button type="submit" loading={submitLoading} className="hover-scale">
              {selectedAppointment ? 'Update' : 'Create'} Appointment
            </Button>
          </div>
        </form>
      </Modal>

      {/* Details Modal */}
      <Modal
        isOpen={showDetailsModal}
        onClose={() => setShowDetailsModal(false)}
        title="Appointment Details"
      >
        {selectedAppointment && (
          <div className="space-y-4">
            <div className="animate-fade-in-up">
              <h3 className="text-sm font-medium text-gray-500">Patient</h3>
              <p className="mt-1 text-sm text-gray-900 font-medium">{selectedAppointment.client?.name}</p>
              <p className="text-sm text-gray-600">{selectedAppointment.client?.email}</p>
            </div>
            <div className="animate-fade-in-up animate-delay-100">
              <h3 className="text-sm font-medium text-gray-500">Doctor</h3>
              <p className="mt-1 text-sm text-gray-900 font-medium">Dr. {selectedAppointment.doctor?.name}</p>
            </div>
            <div className="animate-fade-in-up animate-delay-200">
              <h3 className="text-sm font-medium text-gray-500">Date & Time</h3>
              <p className="mt-1 text-sm text-gray-900">
                {new Date(selectedAppointment.appointment_date).toLocaleDateString()} at {selectedAppointment.start_time} - {selectedAppointment.end_time}
              </p>
            </div>
            <div className="animate-fade-in-up animate-delay-300">
              <h3 className="text-sm font-medium text-gray-500">Status</h3>
              <span className={`mt-1 inline-block px-3 py-1 text-xs font-medium rounded-full ${getStatusBadgeClass(selectedAppointment.status)} transition-all duration-300`}>
                {selectedAppointment.status}
              </span>
            </div>
            {selectedAppointment.reason && (
              <div className="animate-fade-in-up animate-delay-400">
                <h3 className="text-sm font-medium text-gray-500">Reason</h3>
                <p className="mt-1 text-sm text-gray-900">{selectedAppointment.reason}</p>
              </div>
            )}
            {selectedAppointment.notes && (
              <div className="animate-fade-in-up animate-delay-400">
                <h3 className="text-sm font-medium text-gray-500">Notes</h3>
                <p className="mt-1 text-sm text-gray-900">{selectedAppointment.notes}</p>
              </div>
            )}
            <div className="pt-4 border-t animate-fade-in-up animate-delay-400">
              <h3 className="text-sm font-medium text-gray-500 mb-3">Update Status</h3>
              <div className="flex flex-wrap gap-2">
                {['pending', 'approved', 'declined', 'completed', 'cancelled'].map((status, index) => (
                  <Button
                    key={status}
                    size="sm"
                    variant={selectedAppointment.status === status ? 'primary' : 'secondary'}
                    onClick={() => {
                      handleUpdateStatus(selectedAppointment.id, status);
                      setShowDetailsModal(false);
                    }}
                    className="hover-scale"
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
