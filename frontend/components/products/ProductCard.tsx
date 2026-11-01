'use client';

import React from 'react';
import Link from 'next/link';
import { Scale, Check, ArrowRight, ShieldAlert } from 'lucide-react';
import { Product } from '../../types';
import { StockBadge } from '../ui/Badge';
import { useCompare } from '../../context/CompareContext';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { isInCompare, addToCompare } = useCompare();
  const compared = isInCompare(product._id);

  // Category name fallback
  const categoryName = typeof product.category === 'object' ? product.category.name : '';
  const firstSpecEntries = Object.entries(product.specifications || {}).slice(0, 2);

  return (
    <div className="group bg-white rounded-xl border border-slate-200 hover:border-slate-300 hover:shadow-cardHover transition-all duration-200 flex flex-col h-full overflow-hidden">
      {/* Top Image & Badges */}
      <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden border-b border-slate-100">
        <img
          src={
            product.images?.[0] ||
            'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=600&q=80'
          }
          alt={product.name}
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
          loading="lazy"
        />

        {/* Floating Stock Badge */}
        <div className="absolute top-3 left-3">
          <StockBadge status={product.stockStatus} />
        </div>

        {/* Floating Compare Action */}
        <button
          onClick={(e) => {
            e.preventDefault();
            addToCompare(product);
          }}
          className={`absolute top-3 right-3 p-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1 shadow-sm transition-colors ${
            compared
              ? 'bg-navy-900 text-white border-navy-900'
              : 'bg-white/95 backdrop-blur-sm text-slate-700 hover:text-navy-900 border-slate-300'
          }`}
          title={compared ? 'Remove from comparison' : 'Add to compare'}
        >
          {compared ? <Check className="w-3.5 h-3.5" /> : <Scale className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline">{compared ? 'Compared' : 'Compare'}</span>
        </button>

        {product.isFeatured && (
          <div className="absolute bottom-3 left-3">
            <span className="bg-sky-600 text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded shadow-sm">
              Featured Supply
            </span>
          </div>
        )}
      </div>

      {/* Product Content Details */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Brand & Category & SKU */}
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
            <span className="font-semibold text-sky-800">{product.brand}</span>
            <span className="font-mono text-slate-400">SKU: {product.sku}</span>
          </div>

          {/* Product Title */}
          <Link href={`/products/${product.slug}`} className="block group-hover:text-navy-800 transition-colors">
            <h3 className="font-bold text-slate-900 text-base line-clamp-2 leading-snug">
              {product.name}
            </h3>
          </Link>

          {/* Short Description */}
          <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">
            {product.shortDescription}
          </p>

          {/* Key Specifications Preview */}
          {firstSpecEntries.length > 0 && (
            <div className="mt-3.5 pt-3 border-t border-slate-100 space-y-1">
              {firstSpecEntries.map(([key, val]) => (
                <div key={key} className="flex justify-between text-[11px]">
                  <span className="text-slate-500 truncate mr-2">{key}:</span>
                  <span className="font-medium text-slate-800 text-right truncate max-w-[150px]">
                    {val}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pricing, Pack & Actions */}
        <div className="mt-4 pt-3.5 border-t border-slate-100">
          <div className="flex items-baseline justify-between mb-3">
            <div>
              <div className="text-lg font-bold text-navy-950">
                ${product.price.toFixed(2)}
                <span className="text-xs font-normal text-slate-500 ml-1">USD</span>
              </div>
              <div className="text-[11px] text-slate-500">
                {product.packQuantity} (Min: {product.minOrderQuantity} pack)
              </div>
            </div>
            <span className="text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
              Demo Price
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Link
              href={`/products/${product.slug}`}
              className="w-full text-center py-2 px-3 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors flex items-center justify-center gap-1"
            >
              <span>Specs</span>
              <ArrowRight className="w-3 h-3 text-slate-500" />
            </Link>
            <Link
              href={`/enquiry?productId=${product._id}&productName=${encodeURIComponent(product.name)}`}
              className="w-full text-center py-2 px-3 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg shadow-sm transition-colors flex items-center justify-center"
            >
              Enquire
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
