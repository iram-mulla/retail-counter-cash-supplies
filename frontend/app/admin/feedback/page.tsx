'use client';

import React, { useEffect, useState } from 'react';
import { MessageSquare, RefreshCw } from 'lucide-react';
import { fetchApi } from '../../../lib/api';
import { Feedback } from '../../../types';
import { formatIndianDateTime } from '../../../lib/market';

export default function AdminFeedbackPage() {
  const [items, setItems] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = async (statusFilter = status) => {
    setLoading(true);
    setError('');
    try {
      const qs = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : '';
      const res = await fetchApi<{ success: boolean; feedback: Feedback[] }>(`/feedback${qs}`);
      setItems(res.feedback || []);
    } catch (e: any) {
      setError(e?.message || 'Failed to load feedback.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(''); }, []);

  const updateStatus = async (id: string, nextStatus: 'new' | 'reviewed' | 'resolved') => {
    setSavingId(id);
    setError('');
    try {
      const res = await fetchApi<{ success: boolean; feedback: Feedback }>(`/feedback/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setItems((prev) => prev.map((f) => (f._id === id ? { ...f, ...res.feedback } : f)));
    } catch (e: any) {
      setError(e?.message || 'Failed to update feedback status.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-950">Customer Feedback</h1>
          <p className="text-xs text-slate-500 mt-1">Admin-only view of feedback records stored in the database. Status updates are validated server-side.</p>
        </div>
        <button onClick={() => load()} className="inline-flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg border border-slate-300 bg-white hover:bg-slate-50">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center gap-3">
        <label className="text-sm font-medium text-slate-700">Status</label>
        <select value={status} onChange={(e) => { setStatus(e.target.value); load(e.target.value); }} className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
          <option value="">All</option>
          <option value="new">New</option>
          <option value="reviewed">Reviewed</option>
          <option value="resolved">Resolved</option>
        </select>
      </div>

      {error && <div className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3">{error}</div>}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-navy-800" />
          <h2 className="font-bold text-slate-900">Feedback Records</h2>
          <span className="text-xs text-slate-500">({items.length})</span>
        </div>
        {loading ? (
          <div className="p-8 text-sm text-slate-500">Loading feedback...</div>
        ) : items.length === 0 ? (
          <div className="p-8 text-sm text-slate-500">No feedback records found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Received</th>
                  <th className="py-3 px-4">Name / Company</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Rating</th>
                  <th className="py-3 px-4">Message</th>
                  <th className="py-3 px-4">Page</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((f) => (
                  <tr key={f._id} className="align-top hover:bg-slate-50/60">
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap">{formatIndianDateTime(f.createdAt)}</td>
                    <td className="py-3 px-4"><div className="font-semibold text-slate-900">{f.name}</div><div className="text-[11px] text-slate-500">{f.companyName || '-'}</div></td>
                    <td className="py-3 px-4 text-slate-600"><div>{f.email || '-'}</div><div className="text-[11px] text-slate-500">{f.phone || ''}</div></td>
                    <td className="py-3 px-4 text-slate-700">{f.rating ?? '-'}</td>
                    <td className="py-3 px-4 text-slate-700 min-w-[280px] whitespace-pre-wrap">{f.message}</td>
                    <td className="py-3 px-4 text-slate-500">{f.page || '-'}</td>
                    <td className="py-3 px-4">
                      <select
                        value={f.status}
                        disabled={savingId === f._id}
                        onChange={(e) => updateStatus(f._id, e.target.value as 'new' | 'reviewed' | 'resolved')}
                        className="px-2 py-1.5 rounded-lg text-[11px] font-semibold border border-slate-300 bg-white"
                      >
                        <option value="new">New</option>
                        <option value="reviewed">Reviewed</option>
                        <option value="resolved">Resolved</option>
                      </select>
                      <div className="text-[10px] text-slate-400 mt-1">{savingId === f._id ? 'Saving...' : `Updated: ${f.updatedAt ? formatIndianDateTime(f.updatedAt) : '-'}`}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
