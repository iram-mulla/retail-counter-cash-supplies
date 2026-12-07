import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Mail, Phone, MapPin, AlertCircle, FileCheck } from 'lucide-react';
import { MARKET_CONFIG } from '../../lib/market';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-navy-950 text-slate-300 pt-16 pb-10 border-t border-navy-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 pb-14 border-b border-navy-900">
          {/* Col 1: Brand & Overview */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-400/20 text-sky-400 flex items-center justify-center">
                <ShieldCheck className="w-6 h-6 text-sky-400" />
              </div>
              <span className="font-extrabold text-white text-lg tracking-tight">
                Retail Counter & Cash Handling
              </span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              India-focused B2B catalogue for retail cash desks, cash-handling supplies, security packaging and transaction record books.
            </p>
            <div className="text-xs text-slate-400 flex items-center gap-2 pt-1 font-medium">
              <FileCheck className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              <span>Supplier specifications and availability require confirmation.</span>
            </div>
          </div>

          {/* Col 2: Categories */}
          <div>
            <h4 className="text-white text-xs font-bold uppercase tracking-wider mb-5 text-sky-400">
              Product Categories
            </h4>
            <ul className="space-y-3 text-sm text-slate-300">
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
              <li className="pt-2">
                <Link
                  href="/products"
                  className="text-sky-400 hover:text-sky-300 font-bold inline-flex items-center gap-1 text-sm"
                >
                  Browse Full Catalogue &rarr;
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Quick Navigation */}
          <div>
            <h4 className="text-white text-xs font-bold uppercase tracking-wider mb-5 text-sky-400">
              Procurement & Tools
            </h4>
            <ul className="space-y-3 text-sm text-slate-300">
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
                <a
                  href="/store-flyer.pdf"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-white transition-colors"
                >
                  View Store Flyer (PDF)
                </a>
              </li>
              <li>
                <Link href="/admin" className="hover:text-white transition-colors">
                  Administration Console
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Commercial Inquiries */}
          <div className="space-y-4">
            <h4 className="text-white text-xs font-bold uppercase tracking-wider mb-5 text-sky-400">
              Commercial Help Desk
            </h4>
            <div className="flex items-start gap-3 text-sm text-slate-300">
              <Phone className="w-5 h-5 text-sky-400 mt-0.5 flex-shrink-0" />
              <div>
                <div className="text-white font-bold text-base">{MARKET_CONFIG.contacts.phone}</div>
                <div className="text-xs text-slate-400">Business hours to be updated</div>
              </div>
            </div>
            <div className="flex items-center gap-3 text-sm text-slate-300">
              <Mail className="w-5 h-5 text-sky-400 flex-shrink-0" />
              <span>{MARKET_CONFIG.contacts.email}</span>
            </div>
            <div className="flex items-start gap-3 text-sm text-slate-300">
              <MapPin className="w-5 h-5 text-sky-400 mt-0.5 flex-shrink-0" />
              <span>Company Address: {MARKET_CONFIG.contacts.address}</span>
            </div>
            <div className="text-xs text-slate-400 pl-8">
              GSTIN: {MARKET_CONFIG.contacts.gstin}
            </div>
          </div>
        </div>

        {/* Regulatory & Demonstration Disclaimer */}
        <div className="my-10 p-5 rounded-2xl bg-navy-900/80 border border-navy-800 text-xs sm:text-sm text-slate-300 leading-relaxed flex items-start gap-3.5 shadow-sm">
          <AlertCircle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
          <div>
            <strong className="text-white font-bold">Demonstration Notice:</strong> Product listings and INR prices are illustrative only. Supplier prices, taxes, shipping, availability and technical specifications have not been independently confirmed. Detector pens are not guaranteed counterfeit-detection tools. No regulatory, RBI or bank approval is claimed.
          </div>
        </div>

        {/* Bottom Credits */}
        <div className="flex flex-col sm:flex-row items-center justify-between text-xs sm:text-sm text-slate-400 gap-4">
          <p>© {new Date().getFullYear()} Retail Counter & Cash Handling Supplies. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <span>Next.js + Express + MongoDB Architecture</span>
            <span className="text-emerald-400 font-bold">INR · en-IN · India</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
