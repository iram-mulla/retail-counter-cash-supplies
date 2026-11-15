'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Inbox,
  Search,
  Filter,
  Eye,
  X,
  CheckCircle,
  Clock,
  Send,
  Building,
  Mail,
  Phone,
  AlertCircle,
  FileEdit,
} from 'lucide-react';
import { fetchApi } from '../../../lib/api';
import { Enquiry, EnquiryStatus } from '../../../types';
import { EnquiryStatusBadge } from '../../../components/ui/Badge';
import { formatBusinessAddress, formatIndianDate, formatIndianDateTime, formatPhone } from '../../../lib/market';

function AdminEnquiriesContent() {
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get('status') || '';
  const initialId = searchParams.get('id') || '';

  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Detail & Status Update Drawer / Modal
  const [selectedEnquiry, setSelectedEnquiry] = useState<Enquiry | null>(null);
  const [newStatus, setNewStatus] = useState<EnquiryStatus>('pending');
  const [adminNotes, setAdminNotes] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateSuccess, setUpdateSuccess] = useState(false);

  const loadEnquiries = async () => {
    setLoading(true);
    try {
      const query = new URLSearchParams();
      if (statusFilter) query.set('status', statusFilter);
      if (search) query.set('search', search);
      query.set('page', page.toString());
      query.set('limit', '10');

      const res = await fetchApi<{ enquiries: Enquiry[]; totalPages: number }>(
        `/enquiries?${query.toString()}`
      );
      if (res?.enquiries) {
        setEnquiries(res.enquiries);
        setTotalPages(res.totalPages || 1);

        if (initialId) {
          const found = res.enquiries.find((e) => e._id === initialId);
          if (found) {
            handleOpenDetail(found);
          }
        }
      }
    } catch (err) {
      console.error('Error fetching enquiries:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEnquiries();
  }, [statusFilter, search, page]);

  const handleOpenDetail = (enq: Enquiry) => {
    setSelectedEnquiry(enq);
    setNewStatus(enq.status);
    setAdminNotes(enq.adminNotes || '');
    setUpdateSuccess(false);
  };

  const handleSaveStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEnquiry) return;
    setIsUpdating(true);
    setUpdateSuccess(false);

    try {
      const res = await fetchApi<{ success: boolean; enquiry: Enquiry }>(
        `/enquiries/${selectedEnquiry._id}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            status: newStatus,
            adminNotes: adminNotes.trim(),
          }),
        }
      );

      if (res?.enquiry) {
        setSelectedEnquiry(res.enquiry);
        setUpdateSuccess(true);
        await loadEnquiries();
      }
    } catch (err: any) {
      alert(`Error updating enquiry: ${err.message}`);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-navy-950">
          Commercial Enquiry Desk
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Review customer wholesale requisitions, update commercial dispatch statuses, and log pricing notes.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by customer, company, product..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:ring-1 focus:ring-navy-800"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        </div>

        <div className="w-full sm:w-auto flex items-center gap-3">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="w-full sm:w-48 text-xs p-2 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none"
          >
            <option value="">All Enquiry Statuses</option>
            <option value="pending">Pending Review</option>
            <option value="reviewed">Reviewed</option>
            <option value="quoted">Quote Issued</option>
            <option value="resolved">Resolved</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Enquiries Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Contact & Company</th>
                <th className="py-3 px-4">Product Requisition</th>
                <th className="py-3 px-4">Qty</th>
                <th className="py-3 px-4">Commercial Status</th>
                <th className="py-3 px-4">Received Date</th>
                <th className="py-3 px-4 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    Loading commercial enquiries...
                  </td>
                </tr>
              ) : enquiries.length > 0 ? (
                enquiries.map((enq) => (
                  <tr key={enq._id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{enq.customerName}</div>
                      <div className="text-[11px] text-slate-500">{enq.businessName}</div>
                      <div className="text-[10px] text-slate-400">{enq.email}</div>
                      <div className="text-[10px] text-slate-500">{formatPhone(enq.phone)}</div>
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      <div className="font-semibold text-slate-800 truncate">
                        {enq.productName || 'General Wholesale Request'}
                      </div>
                      <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                        {enq.message}
                      </p>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">
                      {enq.requiredQuantity} units
                    </td>
                    <td className="py-3 px-4">
                      <EnquiryStatusBadge status={enq.status} />
                    </td>
                    <td className="py-3 px-4 text-slate-500">
                      {formatIndianDate(enq.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleOpenDetail(enq)}
                        className="py-1 px-3 bg-slate-100 hover:bg-navy-900 hover:text-white rounded-md text-slate-700 font-semibold transition-colors"
                      >
                        Inspect & Edit
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No enquiries found matching filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-200 flex items-center justify-between text-xs">
            <button
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page <= 1}
              className="px-3 py-1.5 border border-slate-300 rounded-md disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-slate-600">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              disabled={page >= totalPages}
              className="px-3 py-1.5 border border-slate-300 rounded-md disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Enquiry Detail & Commercial Status Update Modal */}
      {selectedEnquiry && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 sm:p-8 space-y-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-900 text-lg">
                  Enquiry Dossier #{selectedEnquiry._id.slice(-6).toUpperCase()}
                </h3>
                <div className="text-xs text-slate-500">
                  Received on {formatIndianDateTime(selectedEnquiry.createdAt)}
                </div>
              </div>
              <button
                onClick={() => setSelectedEnquiry(null)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-md"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {updateSuccess && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>Enquiry status and internal notes updated successfully.</span>
              </div>
            )}

            {/* Customer Contact Card */}
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Customer:</span>
                <strong className="text-slate-900">{selectedEnquiry.customerName}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Business / Store:</span>
                <strong className="text-slate-900">{selectedEnquiry.businessName}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Email:</span>
                <a
                  href={`mailto:${selectedEnquiry.email}`}
                  className="text-sky-700 hover:underline font-medium"
                >
                  {selectedEnquiry.email}
                </a>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Direct Phone:</span>
                <a
                  href={`tel:${selectedEnquiry.phone}`}
                  className="text-slate-800 font-mono font-medium"
                >
                  {formatPhone(selectedEnquiry.phone)}
                </a>
              </div>
              <div className="flex items-start justify-between gap-4">
                <span className="text-slate-500">Business address:</span>
                <strong className="text-slate-900 text-right">
                  {formatBusinessAddress(selectedEnquiry)}
                </strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">GSTIN:</span>
                <strong className="text-slate-900">{selectedEnquiry.gstin || 'Not provided'}</strong>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-slate-200">
                <span className="text-slate-500">Requisition Target:</span>
                <strong className="text-navy-900">
                  {selectedEnquiry.productName || 'General Bulk Supplies'}
                </strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Requested Volume:</span>
                <strong className="text-slate-900">{selectedEnquiry.requiredQuantity} units</strong>
              </div>
            </div>

            {/* Message Body */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Client Requirement Notes
              </label>
              <div className="p-3.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                {selectedEnquiry.message}
              </div>
            </div>

            {/* Status & Admin Notes Update Form */}
            <form onSubmit={handleSaveStatus} className="pt-2 border-t border-slate-100 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Commercial Workflow Status
                </label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as EnquiryStatus)}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none"
                >
                  <option value="pending">Pending Review</option>
                  <option value="reviewed">Reviewed</option>
                  <option value="quoted">Price Quote Issued</option>
                  <option value="resolved">Resolved / Order Placed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Internal Commercial Desk Notes
                </label>
                <textarea
                  rows={3}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Record quotation pricing tiers, phone call log, or custom production arrangements..."
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedEnquiry(null)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="px-6 py-2 bg-navy-900 hover:bg-navy-800 disabled:opacity-50 text-white rounded-lg text-xs font-bold shadow-sm"
                >
                  {isUpdating ? 'Saving Changes...' : 'Save Status & Notes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminEnquiriesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-slate-500">Loading enquiry desk...</div>}>
      <AdminEnquiriesContent />
    </Suspense>
  );
}
