'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Mail,
  Phone,
  Building2,
  Clock,
  ShieldCheck,
  ChevronRight,
  HelpCircle,
  FileCheck2,
} from 'lucide-react';
import { EnquiryForm } from '../../components/enquiry/EnquiryForm';
import { FeedbackForm } from '../../components/feedback/FeedbackForm';
import { MARKET_CONFIG } from '../../lib/market';

function EnquiryContent() {
  const searchParams = useSearchParams();
  const productId = searchParams.get('productId') || '';
  const productName = searchParams.get('productName') || '';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-8">
      {/* Breadcrumb Navigation */}
      <nav className="flex items-center gap-2 text-xs text-slate-500">
        <Link href="/" className="hover:text-slate-900 transition-colors">
          Home
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <Link href="/products" className="hover:text-slate-900 transition-colors">
          Supplies
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="font-semibold text-slate-800">Commercial Enquiry</span>
      </nav>

      {/* Header Banner */}
      <div className="bg-navy-950 text-white rounded-2xl p-6 sm:p-10 border border-navy-900 relative overflow-hidden shadow-sm">
        <div className="max-w-3xl relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-navy-800 text-sky-400 text-xs font-semibold mb-3">
            <Mail className="w-3.5 h-3.5" />
            <span>Commercial Procurement Desk</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
            Wholesale B2B Product & Supply Enquiry
          </h1>
          <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
            Submit your requisition details below for volume pricing tiers, custom serial barcode printing on tamper bags, or recurring store-level replenishments.
          </p>
        </div>
      </div>

      {/* Main Grid: Form + Logistics Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8">
          <EnquiryForm initialProductId={productId} initialProductName={productName} />
        </div>

        {/* Sidebar Info (4 Cols) */}
        <div className="lg:col-span-4 space-y-6">
          <FeedbackForm />
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
            <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <Building2 className="w-4 h-4 text-navy-800" />
              <span>Procurement Terms</span>
            </h3>

            <div className="space-y-4 text-xs text-slate-600">
              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-sky-700 flex-shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-800 block">Response Window</strong>
                  Response time will be confirmed by the business after receiving your enquiry.
                </div>
              </div>

              <div className="flex items-start gap-3">
                <FileCheck2 className="w-4 h-4 text-emerald-700 flex-shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-800 block">Commercial Terms</strong>
                  Pricing, applicable taxes, shipping and payment terms are confirmed in the quotation.
                </div>
              </div>

              <div className="flex items-start gap-3">
                <ShieldCheck className="w-4 h-4 text-navy-800 flex-shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-800 block">Custom Serialization</strong>
                  Ask the supplier to confirm any serialisation or branch identification requirements.
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100">
              <div className="text-xs text-slate-500 mb-1">Direct Procurement Line:</div>
              <div className="font-bold text-navy-950 text-base">{MARKET_CONFIG.contacts.phone}</div>
              <div className="text-[11px] text-slate-400">Business hours: To be updated</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function EnquiryPage() {
  return (
    <Suspense fallback={
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-16 text-center text-slate-500">
        Loading enquiry portal...
      </div>
    }>
      <EnquiryContent />
    </Suspense>
  );
}
