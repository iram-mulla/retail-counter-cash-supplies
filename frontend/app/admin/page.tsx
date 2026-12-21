'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Package,
  Layers,
  Inbox,
  AlertCircle,
  ArrowRight,
  TrendingUp,
  Clock,
  CheckCircle,
  PackageCheck,
  ShieldAlert,
} from 'lucide-react';
import { fetchApi } from '../../lib/api';
import { DashboardStats } from '../../types';
import { EnquiryStatusBadge, StockBadge } from '../../components/ui/Badge';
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
    {
      label: 'Total Products',
      val: stats?.totalProducts || 0,
      icon: Package,
      href: '/admin/products',
      color: 'text-sky-600 bg-sky-50',
    },
    {
      label: 'Product Categories',
      val: stats?.totalCategories || 0,
      icon: Layers,
      href: '/admin/categories',
      color: 'text-indigo-600 bg-indigo-50',
    },
    {
      label: 'Total Enquiries',
      val: stats?.totalEnquiries || 0,
      icon: Inbox,
      href: '/admin/enquiries',
      color: 'text-navy-800 bg-navy-50',
    },
    {
      label: 'Pending Review',
      val: stats?.pendingEnquiries || 0,
      icon: Clock,
      href: '/admin/enquiries?status=pending',
      color: 'text-amber-600 bg-amber-50',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-950">
          Executive Commercial Dashboard
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Catalogue, stock-status and enquiry counts from the current database records.
        </p>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {kpis.map((kpi) => (
          <Link
            key={kpi.label}
            href={kpi.href}
            className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-slate-300 hover:shadow-card transition-all flex items-center justify-between group"
          >
            <div>
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                {kpi.label}
              </div>
              <div className="text-2xl font-black text-navy-950 mt-1">{kpi.val}</div>
            </div>
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${kpi.color}`}>
              <kpi.icon className="w-6 h-6" />
            </div>
          </Link>
        ))}
      </div>

      {/* Stock Availability Breakdown Cards */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <h2 className="text-base font-bold text-navy-950">
          Catalogue Inventory Availability
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 text-center">
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100">
            <div className="text-xs font-bold text-emerald-800 uppercase tracking-wider">
              In Stock
            </div>
            <div className="text-2xl font-extrabold text-emerald-950 mt-1">
              {stats?.stockStatus?.in_stock || 0}
            </div>
            <div className="text-[11px] text-emerald-700 mt-0.5">Ready for immediate dispatch</div>
          </div>

          <div className="p-4 rounded-xl bg-amber-50 border border-amber-100">
            <div className="text-xs font-bold text-amber-800 uppercase tracking-wider">
              Low Stock
            </div>
            <div className="text-2xl font-extrabold text-amber-950 mt-1">
              {stats?.stockStatus?.low_stock || 0}
            </div>
            <div className="text-[11px] text-amber-700 mt-0.5">Replenishment recommended</div>
          </div>

          <div className="p-4 rounded-xl bg-sky-50 border border-sky-100">
            <div className="text-xs font-bold text-sky-800 uppercase tracking-wider">
              Made to Order
            </div>
            <div className="text-2xl font-extrabold text-sky-950 mt-1">
              {stats?.stockStatus?.made_to_order || 0}
            </div>
            <div className="text-[11px] text-sky-700 mt-0.5">Special manufacturing run</div>
          </div>

          <div className="p-4 rounded-xl bg-rose-50 border border-rose-100">
            <div className="text-xs font-bold text-rose-800 uppercase tracking-wider">
              Out of Stock
            </div>
            <div className="text-2xl font-extrabold text-rose-950 mt-1">
              {stats?.stockStatus?.out_of_stock || 0}
            </div>
            <div className="text-[11px] text-rose-700 mt-0.5">Back-ordered</div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Unverified
            </div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1">
              {stats?.stockStatus?.unverified || 0}
            </div>
            <div className="text-[11px] text-slate-600 mt-0.5">Availability not confirmed</div>
          </div>
        </div>
      </div>

      {/* Recent Commercial Enquiries Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-navy-950">
              Recent Commercial Enquiries
            </h2>
            <p className="text-xs text-slate-500">
              Incoming wholesale requisitions requiring commercial desk review.
            </p>
          </div>
          <Link
            href="/admin/enquiries"
            className="text-xs font-bold text-sky-700 hover:text-sky-900 inline-flex items-center gap-1"
          >
            <span>View All Enquiries</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Contact & Company</th>
                <th className="py-3 px-4">Product Requisition</th>
                <th className="py-3 px-4">Qty</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Received</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stats?.recentEnquiries && stats.recentEnquiries.length > 0 ? (
                stats.recentEnquiries.map((enq) => (
                  <tr key={enq._id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{enq.customerName}</div>
                      <div className="text-[11px] text-slate-500">{enq.businessName}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-700 font-medium">
                      {enq.productName || 'General Wholesale Supplies'}
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-slate-800">
                      {enq.requiredQuantity}
                    </td>
                    <td className="py-3 px-4">
                      <EnquiryStatusBadge status={enq.status} />
                    </td>
                    <td className="py-3 px-4 text-slate-500">
                      {formatIndianDate(enq.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        href={`/admin/enquiries?id=${enq._id}`}
                        className="text-navy-900 hover:text-sky-700 font-bold"
                      >
                        Review &rarr;
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No enquiries logged yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
