'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Package,
  Layers,
  Inbox,
  ArrowRight,
  Clock,
  Users,
  UserPlus,
  MessageSquare,
} from 'lucide-react';
import { fetchApi } from '../../lib/api';
import { DashboardStats } from '../../types';
import { EnquiryStatusBadge } from '../../components/ui/Badge';
import { formatIndianDate } from '../../lib/market';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStats() {
      try {
        const res = await fetchApi<{ success: boolean; stats: DashboardStats }>('/admin/stats');
        if (res?.stats) {
          setStats(res.stats);
        }
      } catch (err) {
        console.error('Failed to load admin stats:', err);
      } finally {
        setLoading(false);
      }
    }
    loadStats();
  }, []);

  if (loading) {
    return (
      <div className="space-y-8 animate-pulse">
        <div className="h-8 bg-slate-200 rounded w-1/4" />
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-slate-200 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  const kpis = [
    { label: 'Total Products', val: stats?.totalProducts || 0, icon: Package, href: '/admin/products', color: 'text-sky-600 bg-sky-50' },
    { label: 'Product Categories', val: stats?.totalCategories || 0, icon: Layers, href: '/admin/categories', color: 'text-indigo-600 bg-indigo-50' },
    { label: 'Total Enquiries', val: stats?.totalEnquiries || 0, icon: Inbox, href: '/admin/enquiries', color: 'text-navy-800 bg-navy-50' },
    { label: 'Pending Review', val: stats?.pendingEnquiries || 0, icon: Clock, href: '/admin/enquiries?status=pending', color: 'text-amber-600 bg-amber-50' },
    { label: 'Registered Users', val: stats?.totalUsers || 0, icon: Users, href: '#reports', color: 'text-emerald-700 bg-emerald-50' },
    { label: 'New Users (Today)', val: stats?.newUsersToday || 0, icon: UserPlus, href: '#reports', color: 'text-teal-700 bg-teal-50' },
    { label: 'Feedback Items', val: stats?.totalFeedback || 0, icon: MessageSquare, href: '/admin/feedback', color: 'text-violet-700 bg-violet-50' },
    { label: 'New Feedback', val: stats?.newFeedback || 0, icon: MessageSquare, href: '/admin/feedback', color: 'text-rose-700 bg-rose-50' },
  ];

  const maxAcq = Math.max(1, ...(stats?.dailyAcquisition || []).map((d) => d.count));
  const maxEnq = Math.max(1, ...(stats?.dailyEnquiryTrend || []).map((d) => d.count));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-950">Executive Commercial Dashboard</h1>
        <p className="text-xs text-slate-500 mt-1">Counts and trends are calculated from current database records (no fabricated/demo-report values).</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {kpis.map((kpi) => (
          <Link key={kpi.label} href={kpi.href} className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-slate-300 hover:shadow-card transition-all flex items-center justify-between group">
            <div>
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{kpi.label}</div>
              <div className="text-2xl font-black text-navy-950 mt-1">{kpi.val}</div>
            </div>
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${kpi.color}`}><kpi.icon className="w-6 h-6" /></div>
          </Link>
        ))}
      </div>

      <div id="reports" className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-base font-bold text-navy-950">User Acquisition (Last 14 Days, UTC)</h2>
          <p className="text-xs text-slate-500 mt-1">New registered users per day. Total customers: {stats?.totalCustomers || 0}. Last 7 days: {stats?.newUsersLast7Days || 0}. Last 30 days: {stats?.newUsersLast30Days || 0}.</p>
          <div className="mt-4 space-y-2">
            {(stats?.dailyAcquisition || []).length === 0 && <div className="text-xs text-slate-400">No registrations in the last 14 days.</div>}
            {(stats?.dailyAcquisition || []).map((d) => (
              <div key={d.date} className="flex items-center gap-3 text-xs">
                <div className="w-24 text-slate-500 font-mono">{d.date}</div>
                <div className="flex-1 bg-slate-100 rounded h-3 overflow-hidden"><div className="bg-emerald-500 h-3 rounded" style={{ width: `${(d.count / maxAcq) * 100}%` }} /></div>
                <div className="w-8 text-right font-semibold text-slate-700">{d.count}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-base font-bold text-navy-950">Enquiry Trend (Last 14 Days, UTC)</h2>
          <p className="text-xs text-slate-500 mt-1">Pending: {stats?.pendingEnquiries || 0}. Processed (reviewed/quoted/resolved/cancelled): {stats?.processedEnquiries || 0}.</p>
          <div className="mt-4 space-y-2">
            {(stats?.dailyEnquiryTrend || []).length === 0 && <div className="text-xs text-slate-400">No enquiries in the last 14 days.</div>}
            {(stats?.dailyEnquiryTrend || []).map((d) => (
              <div key={d.date} className="flex items-center gap-3 text-xs">
                <div className="w-24 text-slate-500 font-mono">{d.date}</div>
                <div className="flex-1 bg-slate-100 rounded h-3 overflow-hidden"><div className="bg-sky-600 h-3 rounded" style={{ width: `${(d.count / maxEnq) * 100}%` }} /></div>
                <div className="w-8 text-right font-semibold text-slate-700">{d.count}</div>
              </div>
            ))}
          </div>
          <div className="mt-4 border-t border-slate-100 pt-3">
            <div className="text-xs font-semibold text-slate-700 mb-2">Monthly enquiry totals (last 6 months)</div>
            <div className="flex flex-wrap gap-2">
              {(stats?.monthlyEnquiryTrend || []).length === 0 && <span className="text-xs text-slate-400">No monthly data.</span>}
              {(stats?.monthlyEnquiryTrend || []).map((m) => (
                <span key={m.month} className="text-xs bg-slate-100 border border-slate-200 rounded px-2 py-1 text-slate-700">{m.month}: <strong>{m.count}</strong></span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <h2 className="text-base font-bold text-navy-950">Catalogue Inventory Availability</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 text-center">
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100"><div className="text-xs font-bold text-emerald-800 uppercase tracking-wider">In Stock</div><div className="text-2xl font-extrabold text-emerald-950 mt-1">{stats?.stockStatus?.in_stock || 0}</div></div>
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-100"><div className="text-xs font-bold text-amber-800 uppercase tracking-wider">Low Stock</div><div className="text-2xl font-extrabold text-amber-950 mt-1">{stats?.stockStatus?.low_stock || 0}</div></div>
          <div className="p-4 rounded-xl bg-sky-50 border border-sky-100"><div className="text-xs font-bold text-sky-800 uppercase tracking-wider">Made to Order</div><div className="text-2xl font-extrabold text-sky-950 mt-1">{stats?.stockStatus?.made_to_order || 0}</div></div>
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-100"><div className="text-xs font-bold text-rose-800 uppercase tracking-wider">Out of Stock</div><div className="text-2xl font-extrabold text-rose-950 mt-1">{stats?.stockStatus?.out_of_stock || 0}</div></div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200"><div className="text-xs font-bold text-slate-700 uppercase tracking-wider">Unverified</div><div className="text-2xl font-extrabold text-slate-900 mt-1">{stats?.stockStatus?.unverified || 0}</div></div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between"><div><h2 className="text-base font-bold text-navy-950">Recent Commercial Enquiries</h2><p className="text-xs text-slate-500">Latest records requiring review.</p></div><Link href="/admin/enquiries" className="text-xs font-bold text-sky-700 hover:text-sky-900 inline-flex items-center gap-1"><span>View All</span><ArrowRight className="w-3.5 h-3.5" /></Link></div>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider"><tr><th className="py-3 px-4">Contact</th><th className="py-3 px-4">Product</th><th className="py-3 px-4">Status</th><th className="py-3 px-4">Received</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {(stats?.recentEnquiries || []).length > 0 ? (stats?.recentEnquiries || []).map((enq) => (
                  <tr key={enq._id} className="hover:bg-slate-50/60"><td className="py-3 px-4"><div className="font-bold text-slate-900">{enq.customerName}</div><div className="text-[11px] text-slate-500">{enq.businessName}</div></td><td className="py-3 px-4 text-slate-700">{enq.productName || 'General'}</td><td className="py-3 px-4"><EnquiryStatusBadge status={enq.status} /></td><td className="py-3 px-4 text-slate-500">{formatIndianDate(enq.createdAt)}</td></tr>
                )) : (<tr><td colSpan={4} className="py-8 text-center text-slate-400">No enquiries logged yet.</td></tr>)}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between"><div><h2 className="text-base font-bold text-navy-950">Recent Customer Feedback</h2><p className="text-xs text-slate-500">Latest feedback records from the database.</p></div><Link href="/admin/feedback" className="text-xs font-bold text-sky-700 hover:text-sky-900 inline-flex items-center gap-1"><span>View All</span><ArrowRight className="w-3.5 h-3.5" /></Link></div>
          <div className="space-y-3">
            {(stats?.recentFeedback || []).length === 0 && <div className="text-xs text-slate-400 border border-slate-200 rounded-xl p-6 text-center">No feedback recorded yet.</div>}
            {(stats?.recentFeedback || []).map((f) => (
              <div key={f._id} className="border border-slate-200 rounded-xl p-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="text-sm font-semibold text-slate-900">{f.name}{f.companyName ? <span className="text-slate-500 font-normal"> — {f.companyName}</span> : null}</div>
                  <div className="text-[11px] text-slate-500">{formatIndianDate(f.createdAt)}</div>
                </div>
                <div className="text-xs text-slate-600 mt-1 line-clamp-2">{f.message}</div>
                <div className="mt-2 text-[11px] text-slate-500">Rating: {f.rating ?? 'N/A'} · Status: {f.status}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
