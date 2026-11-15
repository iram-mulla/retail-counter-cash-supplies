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
import type { LucideIcon } from 'lucide-react';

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

  const categoryIcons: Record<string, LucideIcon> = {
    'counterfeit-detector-pens': ShieldCheck,
    'money-counting-bands': Layers,
    'duplicate-slip-books': FileText,
    'tamper-evident-deposit-bags': Lock,
  };

  return (
    <div className="space-y-20 pb-20">
      {/* 1. Hero Section */}
      <section
        className="relative bg-navy-950 bg-cover bg-center text-white overflow-hidden py-20 lg:py-28 border-b border-navy-800 shadow-lg"
        style={{
          backgroundImage:
            'linear-gradient(115deg, rgba(6, 20, 42, .98) 0%, rgba(12, 38, 73, .94) 58%, rgba(13, 50, 82, .9) 100%)',
        }}
      >
        <div className="absolute inset-0 bg-[radial-gradient(#1B365D_1px,transparent_1px)] [background-size:28px_28px] opacity-30" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-8">
          <div className="max-w-4xl">
            <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-navy-800/90 border border-navy-700 text-sky-400 text-xs sm:text-sm font-bold mb-8 shadow-sm">
              <Shield className="w-4 h-4 text-sky-400" />
              <span>India-focused B2B procurement catalogue</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-[1.15]">
              Essential Cash Handling & Loss-Prevention Supplies for Modern Retail
            </h1>

            <p className="mt-6 text-lg sm:text-xl text-slate-300 leading-relaxed font-normal max-w-3xl">
              Explore counter and cash-handling supplies for Indian retailers, financial branches, cash-management teams and distributors. Confirm supplier specifications and commercial terms before purchase.
            </p>

            <div className="mt-10 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              <Link
                href="/products"
                className="px-8 py-4 bg-sky-500 hover:bg-sky-400 text-navy-950 font-black rounded-xl shadow-lg hover:shadow-xl transition-all text-center flex items-center justify-center gap-2.5 text-base"
              >
                <span>Explore Full Catalogue</span>
                <ArrowRight className="w-5 h-5" />
              </Link>

              <Link
                href="/enquiry"
                className="px-8 py-4 bg-navy-800/90 hover:bg-navy-800 text-white border border-slate-700 font-bold rounded-xl text-center transition-colors text-base"
              >
                Request Commercial Wholesale Quote
              </Link>
            </div>

            {/* Value Highlights */}
            <div className="mt-14 pt-10 border-t border-navy-800 grid grid-cols-2 sm:grid-cols-3 gap-6 text-sm text-slate-300 font-medium">
              <div className="flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                <span>Indicative prices shown in INR</span>
              </div>
              <div className="flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                <span>Supplier details require confirmation</span>
              </div>
              <div className="flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                <span>Request a business quotation</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Core Product Categories Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-sky-800 mb-1.5">
              Commercial Product Divisions
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-navy-950">
              Four Specialized Product Lines
            </h2>
          </div>
          <Link
            href="/products"
            className="mt-3 md:mt-0 inline-flex items-center gap-1.5 text-sm font-bold text-navy-900 hover:text-sky-700 transition-colors"
          >
            <span>View All Available Products</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
          {categories.map((cat) => {
            const IconComponent = categoryIcons[cat.slug] || ShieldCheck;
            return (
              <Link
                key={cat._id}
                href={`/categories/${cat.slug}`}
                className="group bg-white rounded-2xl border border-slate-200/90 hover:border-navy-300 hover:shadow-cardHover transition-all duration-200 overflow-hidden flex flex-col justify-between"
              >
                <div className="relative aspect-video bg-slate-100 overflow-hidden">
                  <img
                    src={cat.imageUrl || 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=600&q=80'}
                    alt={cat.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute top-3.5 right-3.5 w-9 h-9 rounded-xl bg-navy-900 text-sky-400 flex items-center justify-center shadow-md">
                    <IconComponent className="w-5 h-5" />
                  </div>
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-bold text-slate-900 text-lg group-hover:text-navy-900 transition-colors leading-snug">
                      {cat.name}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-500 mt-2.5 line-clamp-3 leading-relaxed">
                      {cat.description}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs sm:text-sm font-bold text-navy-900">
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
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-sky-800 mb-1.5">
              Top Commercial Demands
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-navy-950">
              Featured Retail Cash Supplies
            </h2>
          </div>
          <Link
            href="/products?isFeatured=true"
            className="mt-2 md:mt-0 text-sm font-bold text-navy-900 hover:text-sky-700 transition-colors"
          >
            Filter by Featured Only &rarr;
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-96 rounded-2xl bg-slate-200 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            {featuredProducts.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 4. Why Choose Us / Trust & Compliance */}
      <section className="bg-slate-100/70 border-y border-slate-200 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <h2 className="text-2xl sm:text-4xl font-extrabold text-navy-950">
              A practical catalogue for Indian business buyers
            </h2>
            <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed">
              Compare the listed product categories and submit an enquiry. Supplier capabilities, technical specifications, bank acceptance and availability must be confirmed before purchase.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white p-8 rounded-2xl border border-slate-200/90 shadow-sm space-y-3">
              <div className="w-14 h-14 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center mb-4 border border-navy-100">
                <Shield className="w-7 h-7 text-navy-800" />
              </div>
              <h3 className="font-bold text-slate-900 text-lg">
                Deposit Bag Features
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Confirm bag dimensions, adhesive behaviour, serial numbers, barcode and receipt features with the supplier before placing an order.
              </p>
            </div>

            <div className="bg-white p-8 rounded-2xl border border-slate-200/90 shadow-sm space-y-3">
              <div className="w-14 h-14 rounded-xl bg-sky-50 text-sky-800 flex items-center justify-center mb-4 border border-sky-100">
                <Layers className="w-7 h-7 text-sky-700" />
              </div>
              <h3 className="font-bold text-slate-900 text-lg">
                Cash Bundling Bands
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Material, dimensions, elasticity and suitability for Indian banknotes depend on the selected supplier and must be confirmed.
              </p>
            </div>

            <div className="bg-white p-8 rounded-2xl border border-slate-200/90 shadow-sm space-y-3">
              <div className="w-14 h-14 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center mb-4 border border-emerald-100">
                <FileSpreadsheet className="w-7 h-7 text-emerald-700" />
              </div>
              <h3 className="font-bold text-slate-900 text-lg">
                Manual Transaction Records
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Confirm book format, paper, numbering and the intended use with the supplier. Manual imprinter slips may not suit current card-processing workflows.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Business Enquiry CTA Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="bg-navy-950 text-white rounded-3xl p-8 sm:p-14 relative overflow-hidden shadow-2xl border border-navy-800">
          <div className="max-w-3xl relative z-10">
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight">
              Ready to Equip Your Retail Stores or Financial Branch Network?
            </h2>
            <p className="mt-4 text-slate-300 text-sm sm:text-base leading-relaxed">
              Share your requirements to request product details and a commercial quotation. Prices, applicable taxes, shipping and availability will need confirmation.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                href="/enquiry"
                className="px-8 py-3.5 bg-sky-500 hover:bg-sky-400 text-navy-950 font-bold text-sm sm:text-base rounded-xl shadow-md transition-colors"
              >
                Submit Commercial RFP / Enquiry
              </Link>
              <Link
                href="/compare"
                className="px-8 py-3.5 bg-navy-900 hover:bg-navy-800 text-slate-200 border border-navy-700 font-bold text-sm sm:text-base rounded-xl transition-colors"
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
