'use client';

import React from 'react';
import Link from 'next/link';
import { Scale, Trash2, ArrowRight, Check, X, AlertCircle, Send, ChevronRight, Package } from 'lucide-react';
import { useCompare } from '../../context/CompareContext';
import { StockBadge } from '../../components/ui/Badge';
import { formatINR } from '../../lib/market';
import { resolveApiAssetUrl } from '../../lib/api';

export default function ComparePage() {
  const { compareList, removeFromCompare, clearCompare } = useCompare();

  // Aggregate all unique specification keys across all compared products
  const allSpecKeys = Array.from(
    new Set(
      compareList.flatMap((product) => Object.keys(product.specifications || {}))
    )
  );

  if (compareList.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-20 text-center">
        <div className="w-16 h-16 rounded-2xl bg-navy-50 text-navy-900 flex items-center justify-center mx-auto mb-4 border border-navy-100">
          <Scale className="w-8 h-8 text-navy-800" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900 mb-2">No Products in Comparison</h1>
        <p className="text-sm text-slate-500 max-w-md mx-auto mb-8">
          You haven&apos;t selected any retail cash handling supplies for side-by-side specification comparison yet.
        </p>
        <Link
          href="/products"
          className="inline-flex items-center gap-2 px-6 py-3 bg-navy-900 hover:bg-navy-800 text-white font-bold text-sm rounded-xl shadow-sm transition-colors"
        >
          <span>Browse Supplies to Compare</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-8">
      {/* Header & Breadcrumb */}
      <div>
        <nav className="flex items-center gap-2 text-xs text-slate-500 mb-3">
          <Link href="/" className="hover:text-slate-900 transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <Link href="/products" className="hover:text-slate-900 transition-colors">
            Supplies
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="font-semibold text-slate-800">Product Comparison</span>
        </nav>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-navy-950 flex items-center gap-2.5">
              <Scale className="w-6 h-6 text-sky-700" />
              <span>Specification Comparison Matrix</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Comparing {compareList.length} of 4 selected products side by side.
            </p>
          </div>
          <button
            onClick={clearCompare}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-lg transition-colors self-start sm:self-auto"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Comparison</span>
          </button>
        </div>
      </div>

      {/* Comparison Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-sm border-collapse min-w-[700px]">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="p-4 font-bold text-slate-700 text-xs uppercase tracking-wider w-48">
                Product Supply
              </th>
              {compareList.map((product) => (
                <th key={product._id} className="p-4 align-top w-64 min-w-[200px]">
                  <div className="relative">
                    <button
                      onClick={() => removeFromCompare(product._id)}
                      className="absolute -top-2 -right-2 p-1 text-slate-400 hover:text-rose-600 bg-white rounded-full border border-slate-200 shadow-sm"
                      title="Remove"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                    <div className="aspect-[4/3] rounded-lg bg-slate-100 overflow-hidden mb-3 border border-slate-200">
                      {product.images?.[0] ? (
                        <img
                          src={resolveApiAssetUrl(product.images[0])}
                          alt={product.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center">
                          <Package className="h-8 w-8 text-slate-400" aria-label="Product image pending" />
                        </div>
                      )}
                    </div>
                    <Link
                      href={`/products/${product.slug}`}
                      className="font-bold text-slate-900 text-sm hover:text-navy-800 line-clamp-2 block"
                    >
                      {product.name}
                    </Link>
                    <div className="text-xs text-sky-800 font-semibold mt-1">{product.brand}</div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {/* Price Row */}
            <tr className="hover:bg-slate-50/50">
              <td className="p-4 font-semibold text-slate-700 bg-slate-50/40 text-xs uppercase tracking-wider">
                Indicative Base Price (INR; taxes and shipping excluded)
              </td>
              {compareList.map((p) => (
                <td key={p._id} className="p-4 font-bold text-navy-950 text-base">
                  {p.priceAvailable === false || p.currency !== 'INR'
                    ? 'Price on request'
                    : formatINR(p.price)}
                </td>
              ))}
            </tr>

            {/* Pack Quantity Row */}
            <tr className="hover:bg-slate-50/50">
              <td className="p-4 font-semibold text-slate-700 bg-slate-50/40 text-xs uppercase tracking-wider">
                Pack Packaging
              </td>
              {compareList.map((p) => (
                <td key={p._id} className="p-4 text-slate-800 text-xs">
                  {p.packQuantity}
                </td>
              ))}
            </tr>

            {/* Minimum Order */}
            <tr className="hover:bg-slate-50/50">
              <td className="p-4 font-semibold text-slate-700 bg-slate-50/40 text-xs uppercase tracking-wider">
                Minimum Order (MOQ)
              </td>
              {compareList.map((p) => (
                <td key={p._id} className="p-4 text-slate-800 text-xs">
                  {p.minOrderQuantity} Pack(s)
                </td>
              ))}
            </tr>

            {/* Stock Availability */}
            <tr className="hover:bg-slate-50/50">
              <td className="p-4 font-semibold text-slate-700 bg-slate-50/40 text-xs uppercase tracking-wider">
                Availability
              </td>
              {compareList.map((p) => (
                <td key={p._id} className="p-4">
                  <StockBadge status={p.stockStatus} />
                </td>
              ))}
            </tr>

            {/* SKU */}
            <tr className="hover:bg-slate-50/50">
              <td className="p-4 font-semibold text-slate-700 bg-slate-50/40 text-xs uppercase tracking-wider">
                SKU Identifier
              </td>
              {compareList.map((p) => (
                <td key={p._id} className="p-4 font-mono text-xs text-slate-600">
                  {p.sku}
                </td>
              ))}
            </tr>

            {/* Dynamic Specific Specifications */}
            {allSpecKeys.map((specKey) => (
              <tr key={specKey} className="hover:bg-slate-50/50">
                <td className="p-4 font-semibold text-slate-700 bg-slate-50/40 text-xs uppercase tracking-wider">
                  {specKey}
                </td>
                {compareList.map((p) => (
                  <td key={p._id} className="p-4 text-xs text-slate-800">
                    {p.specifications?.[specKey] ? (
                      p.specifications[specKey]
                    ) : (
                      <span className="text-slate-400 italic">Not applicable</span>
                    )}
                  </td>
                ))}
              </tr>
            ))}

            {/* Action Buttons Row */}
            <tr className="bg-slate-50">
              <td className="p-4 font-semibold text-slate-700 text-xs uppercase tracking-wider">
                Action
              </td>
              {compareList.map((p) => (
                <td key={p._id} className="p-4">
                  <Link
                    href={`/enquiry?productId=${p._id}&productName=${encodeURIComponent(p.name)}`}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-navy-900 hover:bg-navy-800 text-white rounded-lg text-xs font-bold transition-colors shadow-sm"
                  >
                    <span>Enquire</span>
                    <Send className="w-3 h-3 text-sky-400" />
                  </Link>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
