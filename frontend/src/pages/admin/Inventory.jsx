import React, { useState, useEffect } from 'react';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Input from '../../components/Input';
import Modal from '../../components/Modal';
import DataTable from '../../components/DataTable';
import ConfirmDialog from '../../components/ConfirmDialog';
import { 
  PlusIcon, 
  MinusIcon,
  ArrowDownTrayIcon,
  ArrowUpTrayIcon,
  CubeIcon,
  ExclamationTriangleIcon,
  ArchiveBoxIcon
} from '@heroicons/react/24/outline';
import { adminAPI } from '../../api';
import toast from 'react-hot-toast';

export default function AdminInventory() {
  const [transactions, setTransactions] = useState([]);
  const [products, setProducts] = useState([]);
  const [stats, setStats] = useState({
    inbound_total: 0,
    outbound_total: 0,
    low_stock_count: 0,
    total_products: 0,
    archived_count: 0
  });
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState({ isOpen: false, type: '', id: null });
  const [filters, setFilters] = useState({
    type: 'all',
    product_id: '',
    start_date: '',
    end_date: '',
    status: 'active'
  });
  const [formData, setFormData] = useState({
    product_id: '',
    type: 'inbound',
    quantity: '',
    reference_type: '',
    notes: '',
    transaction_date: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    fetchData();
  }, [filters]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [inventoryRes, productsRes, statsRes] = await Promise.all([
        adminAPI.getInventory(filters),
        adminAPI.getProducts(),
        adminAPI.getInventoryStats(filters)
      ]);
      
      setTransactions(inventoryRes.data.data || []);
      setProducts(productsRes.data.data || productsRes.data || []);
      setStats(statsRes.data);
    } catch (error) {
      console.error('Fetch error:', error);
      toast.error('Failed to load inventory data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      await adminAPI.createInventoryTransaction(formData);
      toast.success(`${formData.type === 'inbound' ? 'Stock added' : 'Stock removed'} successfully`);
      setShowModal(false);
      resetForm();
      fetchData();
    } catch (error) {
      const errorMsg = error.response?.data?.message || 'Failed to record transaction';
      toast.error(errorMsg);
    }
  };

  const handleArchive = (id) => {
    setConfirmDialog({
      isOpen: true,
      type: 'archive',
      id: id
    });
  };

  const handleRestore = async (id) => {
    try {
      await adminAPI.restoreInventoryTransaction(id);
      toast.success('Transaction restored successfully');
      fetchData();
    } catch (error) {
      toast.error('Failed to restore transaction');
    }
  };

  const confirmAction = async () => {
    try {
      if (confirmDialog.type === 'archive') {
        await adminAPI.archiveInventoryTransaction(confirmDialog.id);
        toast.success('Transaction archived successfully');
      } else if (confirmDialog.type === 'delete') {
        await adminAPI.deleteInventoryTransaction(confirmDialog.id);
        toast.success('Transaction deleted and stock adjusted');
      }
      fetchData();
    } catch (error) {
      toast.error(`Failed to ${confirmDialog.type} transaction`);
    } finally {
      setConfirmDialog({ isOpen: false, type: '', id: null });
    }
  };

  const handleDelete = (id) => {
    setConfirmDialog({
      isOpen: true,
      type: 'delete',
      id: id
    });
  };

  const resetForm = () => {
    setFormData({
      product_id: '',
      type: 'inbound',
      quantity: '',
      reference_type: '',
      notes: '',
      transaction_date: new Date().toISOString().split('T')[0]
    });
  };

  const getTransactionColor = (type) => {
    return type === 'inbound' 
      ? 'bg-green-100 text-green-700' 
      : 'bg-red-100 text-red-700';
  };

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="mb-6 animate-fade-in-down flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-[#2C3E50] to-[#1ABC9C] bg-clip-text text-transparent">
            Inventory Management
          </h1>
          <p className="text-gray-600 mt-1">Track inbound and outbound stock movements</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setFilters({ ...filters, status: filters.status === 'active' ? 'archived' : 'active' })}
            className={`relative p-2.5 rounded-lg transition-all duration-200 ${
              filters.status === 'archived'
                ? 'bg-[#1ABC9C] text-white hover:bg-[#16A085] shadow-md'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
            title={filters.status === 'archived' ? 'View Active Transactions' : 'View Archived Transactions'}
          >
            <ArchiveBoxIcon className="h-5 w-5" />
            {stats.archived_count > 0 && filters.status === 'active' && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                {stats.archived_count}
              </span>
            )}
          </button>
          <Button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 bg-[#1ABC9C] hover:bg-[#16A085]"
          >
            <PlusIcon className="h-5 w-5" />
            New Transaction
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
        <Card className="animate-scale-in">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Stock In</p>
              <p className="text-3xl font-bold text-green-600">{stats.inbound_total}</p>
            </div>
            <div className="bg-green-500 p-3 rounded-full">
              <ArrowDownTrayIcon className="h-8 w-8 text-white" />
            </div>
          </div>
        </Card>

        <Card className="animate-scale-in" style={{ animationDelay: '100ms' }}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Stock Out</p>
              <p className="text-3xl font-bold text-red-600">{stats.outbound_total}</p>
            </div>
            <div className="bg-red-500 p-3 rounded-full">
              <ArrowUpTrayIcon className="h-8 w-8 text-white" />
            </div>
          </div>
        </Card>

        <Card className="animate-scale-in" style={{ animationDelay: '200ms' }}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Low Stock Items</p>
              <p className="text-3xl font-bold text-yellow-600">{stats.low_stock_count}</p>
            </div>
            <div className="bg-yellow-500 p-3 rounded-full">
              <ExclamationTriangleIcon className="h-8 w-8 text-white" />
            </div>
          </div>
        </Card>

        <Card className="animate-scale-in" style={{ animationDelay: '300ms' }}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Total Products</p>
              <p className="text-3xl font-bold text-[#1ABC9C]">{stats.total_products}</p>
            </div>
            <div className="bg-[#1ABC9C] p-3 rounded-full">
              <CubeIcon className="h-8 w-8 text-white" />
            </div>
          </div>
        </Card>

        <Card className="animate-scale-in" style={{ animationDelay: '400ms' }}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Archived</p>
              <p className="text-3xl font-bold text-gray-600">{stats.archived_count}</p>
            </div>
            <div className="bg-gray-500 p-3 rounded-full">
              <ArchiveBoxIcon className="h-8 w-8 text-white" />
            </div>
          </div>
        </Card>
      </div>

      {/* Filters */}
      <Card className="mb-6 animate-fade-in-up">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1ABC9C] focus:border-transparent"
            >
              <option value="active">Active</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Transaction Type</label>
            <select
              value={filters.type}
              onChange={(e) => setFilters({ ...filters, type: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1ABC9C] focus:border-transparent"
            >
              <option value="all">All Transactions</option>
              <option value="inbound">Inbound Only</option>
              <option value="outbound">Outbound Only</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Product</label>
            <select
              value={filters.product_id}
              onChange={(e) => setFilters({ ...filters, product_id: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1ABC9C] focus:border-transparent"
            >
              <option value="">All Products</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} ({product.product_number})
                </option>
              ))}
            </select>
          </div>

          <Input
            label="Start Date"
            type="date"
            value={filters.start_date}
            onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
          />

          <Input
            label="End Date"
            type="date"
            value={filters.end_date}
            onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
          />
        </div>
      </Card>

      {/* Transactions DataTable */}
      <DataTable
        columns={[
          {
            name: 'DATE',
            selector: row => row.transaction_date,
            sortable: true,
            width: '120px',
            cell: (row) => (
              <div className="text-sm text-gray-900">
                {new Date(row.transaction_date).toLocaleDateString('en-US', { 
                  month: '2-digit', 
                  day: '2-digit', 
                  year: 'numeric' 
                })}
              </div>
            )
          },
          {
            name: 'PRODUCT',
            selector: row => row.product?.name,
            sortable: true,
            searchable: true,
            grow: 2,
            cell: (row) => (
              <div>
                <div className="font-medium text-gray-900 text-sm">{row.product?.name}</div>
                <div className="text-xs text-gray-500 uppercase">{row.product?.product_number}</div>
              </div>
            )
          },
          {
            name: 'TYPE',
            selector: row => row.type,
            sortable: true,
            width: '130px',
            cell: (row) => (
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs font-medium ${getTransactionColor(row.type)}`}>
                {row.type === 'inbound' ? '↓ Inbound' : '↑ Outbound'}
              </span>
            )
          },
          {
            name: 'QUANTITY',
            selector: row => row.quantity,
            sortable: true,
            width: '100px',
            cell: (row) => (
              <span className={`font-semibold text-sm ${row.type === 'inbound' ? 'text-green-600' : 'text-red-600'}`}>
                {row.type === 'inbound' ? '+' : ''}{row.quantity}
              </span>
            )
          },
          {
            name: 'REFERENCE',
            selector: row => row.reference_type,
            width: '140px',
            cell: (row) => (
              <div className="text-sm text-gray-700">
                {row.reference_type || '—'}
              </div>
            )
          },
          {
            name: 'NOTES',
            selector: row => row.notes,
            searchable: true,
            grow: 1.5,
            cell: (row) => (
              <div className="max-w-xs truncate text-sm text-gray-600" title={row.notes}>
                {row.notes || '—'}
              </div>
            )
          },
          {
            name: 'CREATED BY',
            selector: row => row.created_by?.name,
            width: '140px',
            cell: (row) => (
              <div className="text-sm text-blue-600">
                {row.created_by?.name || 'N/A'}
              </div>
            )
          },
          {
            name: 'ACTIONS',
            width: '100px',
            cell: (row) => (
              <div className="flex items-center gap-1.5">
                {row.archived_at ? (
                  <>
                    <button
                      onClick={() => handleRestore(row.id)}
                      className="p-1.5 text-green-600 hover:bg-green-50 rounded transition-colors"
                      title="Restore"
                    >
                      <ArrowUpTrayIcon className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(row.id)}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
                      title="Delete"
                    >
                      <MinusIcon className="h-4 w-4" />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => handleArchive(row.id)}
                      className="p-1.5 text-orange-500 hover:bg-orange-50 rounded transition-colors"
                      title="Archive"
                    >
                      <ArrowDownTrayIcon className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(row.id)}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
                      title="Delete"
                    >
                      <MinusIcon className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>
            )
          }
        ]}
        data={transactions}
        loading={loading}
        searchPlaceholder="Search transactions..."
        pageSize={15}
        className="animate-fade-in-up"
      />

      {/* Add Transaction Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          resetForm();
        }}
        title="New Inventory Transaction"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Product *</label>
            <select
              value={formData.product_id}
              onChange={(e) => setFormData({ ...formData, product_id: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1ABC9C] focus:border-transparent"
              required
            >
              <option value="">Select Product</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} - Stock: {product.stock_quantity} ({product.product_number})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Transaction Type *</label>
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setFormData({ ...formData, type: 'inbound' })}
                className={`p-4 border-2 rounded-lg transition-all ${
                  formData.type === 'inbound'
                    ? 'border-green-500 bg-green-50'
                    : 'border-gray-300 hover:border-green-300'
                }`}
              >
                <ArrowDownTrayIcon className="h-6 w-6 mx-auto mb-2 text-green-600" />
                <span className="block font-medium">Inbound</span>
                <span className="text-xs text-gray-500">Add Stock</span>
              </button>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, type: 'outbound' })}
                className={`p-4 border-2 rounded-lg transition-all ${
                  formData.type === 'outbound'
                    ? 'border-red-500 bg-red-50'
                    : 'border-gray-300 hover:border-red-300'
                }`}
              >
                <ArrowUpTrayIcon className="h-6 w-6 mx-auto mb-2 text-red-600" />
                <span className="block font-medium">Outbound</span>
                <span className="text-xs text-gray-500">Remove Stock</span>
              </button>
            </div>
          </div>

          <Input
            label="Quantity *"
            type="number"
            min="1"
            value={formData.quantity}
            onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
            required
          />

          <Input
            label="Transaction Date *"
            type="date"
            value={formData.transaction_date}
            onChange={(e) => setFormData({ ...formData, transaction_date: e.target.value })}
            required
          />

          <Input
            label="Reference Type"
            placeholder="e.g., Purchase Order, Sale, Return, Adjustment"
            value={formData.reference_type}
            onChange={(e) => setFormData({ ...formData, reference_type: e.target.value })}
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows="3"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1ABC9C] focus:border-transparent"
              placeholder="Additional information..."
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              onClick={() => {
                setShowModal(false);
                resetForm();
              }}
              variant="outline"
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1 bg-[#1ABC9C] hover:bg-[#16A085]"
            >
              Record Transaction
            </Button>
          </div>
        </form>
      </Modal>

      {/* Confirmation Dialog */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        onClose={() => setConfirmDialog({ isOpen: false, type: '', id: null })}
        onConfirm={confirmAction}
        title={confirmDialog.type === 'archive' ? 'Archive Transaction' : 'Delete Transaction'}
        message={
          confirmDialog.type === 'archive'
            ? 'This transaction will be moved to archived view and hidden from active transactions. You can restore it later.'
            : 'This action is permanent and will reverse the stock adjustment. Are you sure you want to continue?'
        }
        confirmText={confirmDialog.type === 'archive' ? 'Archive' : 'Delete'}
        variant={confirmDialog.type === 'archive' ? 'warning' : 'danger'}
      />
    </div>
  );
}
