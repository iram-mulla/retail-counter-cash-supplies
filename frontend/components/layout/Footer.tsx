import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Mail, Phone, MapPin, AlertCircle, FileCheck, ExternalLink } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-navy-950 text-slate-300 pt-14 pb-8 border-t border-navy-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-navy-900">
          {/* Col 1: Brand & Overview */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-sky-500/10 border border-sky-400/20 text-sky-400 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5 text-sky-400" />
              </div>
              <span className="font-bold text-white text-base tracking-tight">
                Retail Counter & Cash Handling
              </span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Wholesale distribution portal for certified cash handling, loss prevention, tamper-evident security packaging, and manual transactional register supplies.
            </p>
            <div className="text-xs text-slate-400 flex items-center gap-2 pt-1">
              <FileCheck className="w-4 h-4 text-emerald-400" />
              <span>Compliant with standard B2B commercial packaging.</span>
            </div>
          </div>

          {/* Col 2: Categories */}
          <div>
            <h4 className="text-white text-xs font-semibold uppercase tracking-wider mb-4">
              Product Categories
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <Link
                  href="/categories/counterfeit-detector-pens"
                  className="hover:text-white transition-colors"
                >
                  Counterfeit Note Detector Pens
                </Link>
              </li>
              <li>
                <Link
                  href="/categories/money-counting-bands"
                  className="hover:text-white transition-colors"
                >
                  Money-Counting Elastic Bands
                </Link>
              </li>
              <li>
                <Link
                  href="/categories/duplicate-slip-books"
                  className="hover:text-white transition-colors"
                >
                  Duplicate Credit Card Slip Books
                </Link>
              </li>
              <li>
                <Link
                  href="/categories/tamper-evident-deposit-bags"
                  className="hover:text-white transition-colors"
                >
                  Numbered Tamper-Evident Cash Bags
                </Link>
              </li>
              <li className="pt-1">
                <Link
                  href="/products"
                  className="text-sky-400 hover:text-sky-300 font-medium inline-flex items-center gap-1"
                >
                  Browse Full Catalogue &rarr;
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Quick Navigation */}
          <div>
            <h4 className="text-white text-xs font-semibold uppercase tracking-wider mb-4">
              Procurement & Tools
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <Link href="/compare" className="hover:text-white transition-colors">
                  Product Comparison Matrix
                </Link>
              </li>
              <li>
                <Link href="/enquiry" className="hover:text-white transition-colors">
                  Request Wholesale Quotation
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-white transition-colors">
                  Client Account Sign In
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-white transition-colors">
                  Open B2B Trade Account
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-white transition-colors">
                  Administration Console
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Commercial Inquiries */}
          <div className="space-y-3">
            <h4 className="text-white text-xs font-semibold uppercase tracking-wider mb-4">
              Commercial Help Desk
            </h4>
            <div className="flex items-start gap-3 text-sm text-slate-400">
              <Phone className="w-4 h-4 text-sky-400 mt-1 flex-shrink-0" />
              <div>
                <div className="text-white font-medium">+1 (800) 555-0199</div>
                <div className="text-xs text-slate-400">Mon - Fri, 8:00 AM - 6:00 PM EST</div>
              </div>
            </div>
            <div className="flex items-center gap-3 text-sm text-slate-400">
              <Mail className="w-4 h-4 text-sky-400 flex-shrink-0" />
              <span>orders@retailcashsupplies.demo</span>
            </div>
            <div className="flex items-start gap-3 text-sm text-slate-400">
              <MapPin className="w-4 h-4 text-sky-400 mt-1 flex-shrink-0" />
              <span>B2B Commercial Logistics Center, Suite 400, Chicago, IL</span>
            </div>
          </div>
        </div>

        {/* Regulatory & Demonstration Disclaimer */}
        <div className="my-8 p-4 rounded-lg bg-navy-900/60 border border-navy-800 text-xs text-slate-400 leading-relaxed flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
          <div>
            <strong className="text-slate-300">Mandatory Demonstration Notice:</strong> This web application represents a functional development milestone (Milestones 1–8: 45% completion). All product listings, brand references, specifications, and wholesale pricing figures are published strictly for demonstration and testing purposes. Counterfeit detector pens are chemical verification aids designed for cotton-fiber banknote substrates and do not guarantee counterfeit detection; verification with polymer notes or genuine bleached paper requires specialized electronic optical analysis.
          </div>
        </div>

        {/* Bottom Credits */}
        <div className="flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-4">
          <p>© {new Date().getFullYear()} Retail Counter & Cash Handling Supplies. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <span className="text-slate-400">Next.js + Express + MongoDB Architecture</span>
            <span className="text-emerald-400 font-medium">Milestone 1–8 Implemented (45%)</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
