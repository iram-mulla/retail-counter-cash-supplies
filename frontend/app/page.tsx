'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  Layers,
  FileText,
  Lock,
  ArrowRight,
  CheckCircle,
  Truck,
  Shield,
  FileSpreadsheet,
  Building2,
  AlertTriangle,
} from 'lucide-react';
import { fetchApi } from '../lib/api';
import { Product, Category } from '../types';
import { ProductCard } from '../components/products/ProductCard';

export default function HomePage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadHomeData() {
      try {
        const [catData, prodData] = await Promise.all([
          fetchApi<{ categories: Category[] }>('/categories'),
          fetchApi<{ products: Product[] }>('/products?isFeatured=true&limit=4'),
        ]);
        if (catData?.categories) setCategories(catData.categories);
        if (prodData?.products) setFeaturedProducts(prodData.products);
      } catch (err) {
        console.error('Failed to load homepage data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadHomeData();
  }, []);

  const categoryIcons: Record<string, any> = {
    'counterfeit-detector-pens': ShieldCheck,
    'money-counting-bands': Layers,
    'duplicate-slip-books': FileText,
    'tamper-evident-deposit-bags': Lock,
  };

  return (
    <div className="space-y-16 pb-16">
      {/* 1. Hero Section */}
      <section className="relative bg-gradient-to-b from-navy-950 via-navy-900 to-navy-950 text-white overflow-hidden py-16 lg:py-24 border-b border-navy-800">
        <div className="absolute inset-0 bg-[radial-gradient(#1B365D_1px,transparent_1px)] [background-size:24px_24px] opacity-40" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-8">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-navy-800/80 border border-navy-700 text-sky-400 text-xs font-semibold mb-6">
              <Shield className="w-3.5 h-3.5" />
              <span>Certified Retail Point-of-Sale & Cash Management Supplies</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
              Essential Cash Handling & Loss-Prevention Supplies for Modern Retail
            </h1>

            <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed font-normal">
              Direct B2B supply of counterfeit detection markers, currency teller bands, manual imprint transaction books, and numbered tamper-evident bank deposit envelopes.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              <Link
                href="/products"
                className="px-6 py-3.5 bg-sky-500 hover:bg-sky-400 text-navy-950 font-bold rounded-lg shadow-md hover:shadow-lg transition-all text-center flex items-center justify-center gap-2"
              >
                <span>Explore Full Catalogue</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                href="/enquiry"
                className="px-6 py-3.5 bg-navy-800/90 hover:bg-navy-800 text-white border border-slate-700 font-semibold rounded-lg text-center transition-colors"
              >
                Request Commercial Wholesale Quote
              </Link>
            </div>

            {/* Value Highlights */}
            <div className="mt-12 pt-8 border-t border-navy-800 grid grid-cols-2 sm:grid-cols-3 gap-6 text-xs text-slate-300">
              <div className="flex items-center gap-2.5">
                <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span>Commercial Volume Packs</span>
              </div>
              <div className="flex items-center gap-2.5">
                <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span>Sequential Tamper VOID Security</span>
              </div>
              <div className="flex items-center gap-2.5">
                <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span>Dispatched from Central Depots</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Core Product Categories Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-sky-800 mb-1">
              Commercial Product Divisions
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-navy-950">
              Four Specialized Product Lines
            </h2>
          </div>
          <Link
            href="/products"
            className="mt-3 md:mt-0 inline-flex items-center gap-1.5 text-sm font-semibold text-navy-900 hover:text-sky-700 transition-colors"
          >
            <span>View All Available Products</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {categories.map((cat) => {
            const IconComponent = categoryIcons[cat.slug] || ShieldCheck;
            return (
              <Link
                key={cat._id}
                href={`/categories/${cat.slug}`}
                className="group bg-white rounded-xl border border-slate-200 hover:border-navy-300 hover:shadow-cardHover transition-all duration-200 overflow-hidden flex flex-col justify-between"
              >
                <div className="relative aspect-video bg-slate-100 overflow-hidden">
                  <img
                    src={cat.imageUrl || 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=600&q=80'}
                    alt={cat.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute top-3 right-3 w-8 h-8 rounded-lg bg-navy-900 text-sky-400 flex items-center justify-center shadow">
                    <IconComponent className="w-4 h-4" />
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-bold text-slate-900 text-base group-hover:text-navy-900 transition-colors">
                      {cat.name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-2 line-clamp-3 leading-relaxed">
                      {cat.description}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-navy-900">
                    <span>{cat.productCount || 0} Supplies Available</span>
                    <span className="text-sky-700 group-hover:translate-x-1 transition-transform">
                      Explore &rarr;
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3. Featured Products Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-sky-800 mb-1">
              Top Commercial Demands
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-navy-950">
              Featured Retail Cash Supplies
            </h2>
          </div>
          <Link
            href="/products?isFeatured=true"
            className="mt-2 md:mt-0 text-sm font-semibold text-navy-900 hover:text-sky-700 transition-colors"
          >
            Filter by Featured Only &rarr;
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-96 rounded-xl bg-slate-200 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredProducts.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 4. Why Choose Us / Trust & Compliance */}
      <section className="bg-slate-100/70 border-y border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-navy-950">
              Built for Commercial Banking & Retail Loss Prevention
            </h2>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              Our products are engineered to withstand high-volume retail transactions, banking compliance protocols, and armored courier transit requirements.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
              <div className="w-12 h-12 rounded-lg bg-navy-50 text-navy-900 flex items-center justify-center mb-4">
                <Shield className="w-6 h-6 text-navy-800" />
              </div>
              <h3 className="font-bold text-slate-900 text-lg mb-2">
                Certified Tamper-Evident Security
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Bank deposit bags feature specialized high-tack VOID adhesives responding instantly to mechanical tampering, freeze attempts, or heat attacks, ensuring an unbroken chain of custody.
              </p>
            </div>

            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
              <div className="w-12 h-12 rounded-lg bg-sky-50 text-sky-800 flex items-center justify-center mb-4">
                <Layers className="w-6 h-6 text-sky-700" />
              </div>
              <h3 className="font-bold text-slate-900 text-lg mb-2">
                High-Tensile Elastic Calibration
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Pure natural crepe rubber formulation offers 700% elongation resilience, preventing premature snapping while preserving banknote edges during long vault containment.
              </p>
            </div>

            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
              <div className="w-12 h-12 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center mb-4">
                <FileSpreadsheet className="w-6 h-6 text-emerald-700" />
              </div>
              <h3 className="font-bold text-slate-900 text-lg mb-2">
                Sequential Numbering & NCR Clarity
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Duplicate credit card slip books and security bags feature pre-printed sequential audit codes for accurate daily till reconciliation and fraud investigation.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Business Enquiry CTA Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="bg-navy-950 text-white rounded-2xl p-8 sm:p-12 relative overflow-hidden shadow-xl border border-navy-800">
          <div className="max-w-2xl relative z-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Ready to Equip Your Retail Stores or Financial Branch Network?
            </h2>
            <p className="mt-3 text-slate-300 text-sm leading-relaxed">
              Speak with our commercial procurement specialists for custom bag serialization, automated recurring shipments, or pallet-level discounts.
            </p>
            <div className="mt-6 flex flex-wrap gap-4">
              <Link
                href="/enquiry"
                className="px-6 py-3 bg-sky-500 hover:bg-sky-400 text-navy-950 font-bold text-sm rounded-lg shadow-md transition-colors"
              >
                Submit Commercial RFP / Enquiry
              </Link>
              <Link
                href="/compare"
                className="px-6 py-3 bg-navy-900 hover:bg-navy-800 text-slate-200 border border-navy-700 font-semibold text-sm rounded-lg transition-colors"
              >
                Compare Key Specifications
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
