'use client';

import React from 'react';
import Link from 'next/link';
import { Scale, X, ArrowRight, Package } from 'lucide-react';
import { useCompare } from '../../context/CompareContext';
import { resolveApiAssetUrl } from '../../lib/api';

export const CompareFloatingBar: React.FC = () => {
  const { compareList, removeFromCompare, clearCompare } = useCompare();

  if (compareList.length === 0) return null;

  return (
    <aside aria-label="Product comparison toolbar" className="fixed bottom-5 right-5 z-40 bg-white/95 backdrop-blur-md border border-navy-200 rounded-xl shadow-2xl p-4 max-w-lg w-full transition-all animate-in fade-in slide-in-from-bottom-4">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-navy-900 text-sky-400 flex items-center justify-center">
            <Scale className="w-4 h-4" />
          </div>
          <div>
            <span className="font-bold text-slate-900 text-sm">Compare Supplies</span>
            <span className="text-xs text-slate-500 ml-2">
              ({compareList.length}/4 selected)
            </span>
          </div>
        </div>
        <button
          onClick={clearCompare}
          className="text-xs text-slate-400 hover:text-rose-600 transition-colors"
        >
          Clear All
        </button>
      </div>

      <div className="flex items-center gap-2 py-3 overflow-x-auto">
        {compareList.map((product) => (
          <div
            key={product._id}
            className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg p-1.5 pr-2 flex-shrink-0 max-w-[150px]"
          >
            {product.images?.[0] ? (
              <img
                src={resolveApiAssetUrl(product.images[0])}
                alt={product.name}
                className="w-7 h-7 rounded object-cover flex-shrink-0"
              />
            ) : (
              <span className="w-7 h-7 rounded bg-slate-100 flex items-center justify-center flex-shrink-0">
                <Package className="w-4 h-4 text-slate-500" aria-hidden="true" />
              </span>
            )}
            <span className="text-xs font-medium text-slate-800 truncate">
              {product.name}
            </span>
            <button
              type="button"
              onClick={() => removeFromCompare(product._id)}
              aria-label={`Remove ${product.name} from comparison`}
              className="text-slate-400 hover:text-rose-500 flex-shrink-0"
              title="Remove"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      <div className="pt-2 flex items-center justify-end gap-2">
        <Link
          href="/compare"
          className="w-full text-center py-2 px-4 bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold rounded-lg shadow-sm flex items-center justify-center gap-1.5 transition-colors"
        >
          <span>View Side-by-Side Comparison</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </aside>
  );
};
