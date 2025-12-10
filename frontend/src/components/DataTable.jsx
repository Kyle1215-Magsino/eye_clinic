import React, { useState, useMemo } from 'react';
import DataTableBase from 'react-data-table-component';
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';

const customStyles = {
  rows: {
    style: {
      minHeight: '60px',
      '&:hover': {
        backgroundColor: '#f9fafb',
        cursor: 'pointer',
      },
    },
  },
  headCells: {
    style: {
      paddingLeft: '8px',
      paddingRight: '8px',
      fontWeight: '600',
      fontSize: '12px',
      textTransform: 'uppercase',
      color: '#6b7280',
      backgroundColor: '#f9fafb',
    },
  },
  cells: {
    style: {
      paddingLeft: '8px',
      paddingRight: '8px',
    },
  },
  pagination: {
    style: {
      borderTop: '1px solid #e5e7eb',
      minHeight: '56px',
    },
    pageButtonsStyle: {
      borderRadius: '6px',
      height: '32px',
      width: '32px',
      padding: '4px',
      margin: '2px',
      cursor: 'pointer',
      transition: 'all 0.3s',
      backgroundColor: 'transparent',
      fill: '#1ABC9C',
      '&:disabled': {
        cursor: 'not-allowed',
        fill: '#9ca3af',
        opacity: 0.5,
      },
      '&:hover:not(:disabled)': {
        backgroundColor: '#E8F8F5',
      },
    },
  },
};

export default function DataTable({ 
  columns, 
  data, 
  loading = false,
  searchable = true,
  searchPlaceholder = "Search...",
  pageSize = 10,
  className = "",
  onRowClicked = null,
  highlightOnHover = true,
  striped = false,
  dense = false
}) {
  const [filterText, setFilterText] = useState('');
  const [resetPaginationToggle, setResetPaginationToggle] = useState(false);

  // Filter data based on search
  const filteredItems = useMemo(() => {
    if (!filterText) return data;

    return data.filter(item => {
      return columns.some(column => {
        if (!column.searchable && column.selector) return false;
        
        const value = typeof column.selector === 'function' 
          ? column.selector(item)
          : item[column.selector];
        
        return value?.toString().toLowerCase().includes(filterText.toLowerCase());
      });
    });
  }, [data, filterText, columns]);

  // Search component
  const SearchComponent = () => (
    <div className="w-full md:w-96 mb-4">
      <div className="relative">
        <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
        <input
          type="text"
          placeholder={searchPlaceholder}
          value={filterText}
          onChange={(e) => {
            setFilterText(e.target.value);
            setResetPaginationToggle(!resetPaginationToggle);
          }}
          className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1ABC9C] focus:border-transparent transition-all"
        />
      </div>
    </div>
  );

  return (
    <div className={`bg-white rounded-xl shadow-sm overflow-hidden ${className}`}>
      {searchable && (
        <div className="p-4 border-b border-gray-200">
          <SearchComponent />
        </div>
      )}
      
      <DataTableBase
        columns={columns}
        data={filteredItems}
        pagination
        paginationResetDefaultPage={resetPaginationToggle}
        paginationPerPage={pageSize}
        paginationRowsPerPageOptions={[5, 10, 15, 20, 25, 50]}
        progressPending={loading}
        progressComponent={
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1ABC9C]"></div>
          </div>
        }
        noDataComponent={
          <div className="text-center py-12 text-gray-500">
            <p className="text-lg font-medium">No data available</p>
            <p className="text-sm mt-2">Try adjusting your search or filters</p>
          </div>
        }
        customStyles={customStyles}
        highlightOnHover={highlightOnHover}
        pointerOnHover={!!onRowClicked}
        onRowClicked={onRowClicked}
        striped={striped}
        dense={dense}
        responsive
      />
    </div>
  );
}
