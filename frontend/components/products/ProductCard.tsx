'use client';

import React from 'react';
import Link from 'next/link';
import { Scale, Check, ArrowRight } from 'lucide-react';
import { Product } from '../../types';
import { StockBadge } from '../ui/Badge';
import { useCompare } from '../../context/CompareContext';
import { formatINR } from '../../lib/market';
import { ProductArtwork } from './ProductArtwork';
import { resolveApiAssetUrl } from '../../lib/api';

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
    <div className="group bg-white rounded-2xl border border-slate-200/90 hover:border-navy-300 hover:shadow-cardHover transition-all duration-200 flex flex-col h-full overflow-hidden">
      {/* Top Image & Badges */}
      <div className="relative aspect-[4/3] bg-slate-50 overflow-hidden border-b border-slate-100">
        {product.images?.[0] ? (
          <img
            src={resolveApiAssetUrl(product.images[0])}
            alt={product.name}
            className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
        ) : (
          <ProductArtwork category={product.category} dataOrigin={product.dataOrigin} />
        )}

        {/* Floating Stock Badge */}
        <div className="absolute top-3.5 left-3.5">
          <StockBadge status={product.stockStatus} />
        </div>

        {/* Floating Compare Action */}
        <button
          onClick={(e) => {
            e.preventDefault();
            addToCompare(product);
          }}
          className={`absolute top-3.5 right-3.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors ${
            compared
              ? 'bg-navy-900 text-white border-navy-900'
              : 'bg-white/95 backdrop-blur-sm text-slate-700 hover:text-navy-900 border-slate-300'
          }`}
          title={compared ? 'Remove from comparison' : 'Add to compare'}
        >
          {compared ? <Check className="w-3.5 h-3.5 text-sky-400" /> : <Scale className="w-3.5 h-3.5" />}
          <span>{compared ? 'Compared' : 'Compare'}</span>
        </button>

        {product.isFeatured && (
          <div className="absolute bottom-3 left-3.5">
            <span className="bg-sky-600 text-white text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md shadow-sm">
              Featured Supply
            </span>
          </div>
        )}
        {product.dataOrigin === 'demo' && (
          <span className="absolute bottom-3 right-3 rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-900">
            Mock data
          </span>
        )}
      </div>

      {/* Product Content Details */}
      <div className="p-6 flex-1 flex flex-col justify-between">
        <div>
          {/* Brand & Category & SKU */}
          <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
            <span className="font-bold text-sky-800 tracking-wide">{product.brand}</span>
            <span className="font-mono text-slate-400">SKU: {product.sku}</span>
          </div>

          {/* Product Title */}
          <Link href={`/products/${product.slug}`} className="block group-hover:text-navy-800 transition-colors">
            <h3 className="font-bold text-slate-900 text-base sm:text-lg line-clamp-2 leading-snug">
              {product.name}
            </h3>
          </Link>

          {/* Short Description */}
          <p className="text-sm text-slate-600 mt-2.5 line-clamp-2 leading-relaxed">
            {product.shortDescription}
          </p>

          {/* Key Specifications Preview */}
          {firstSpecEntries.length > 0 && (
            <div className="mt-4 pt-3.5 border-t border-slate-100 space-y-1.5">
              {firstSpecEntries.map(([key, val]) => (
                <div key={key} className="flex justify-between text-xs">
                  <span className="text-slate-500 truncate mr-2">{key}:</span>
                  <span className="font-semibold text-slate-800 text-right truncate max-w-[160px]">
                    {val}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pricing, Pack & Actions */}
        <div className="mt-5 pt-4 border-t border-slate-100">
          <div className="flex items-baseline justify-between mb-3.5">
            <div>
              <div className="text-2xl font-extrabold text-navy-950">
                {product.priceAvailable === false || product.currency !== 'INR'
                  ? 'Price on request'
                  : formatINR(product.price)}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                {product.packQuantity} <span className="text-slate-400">• MOQ: {product.minOrderQuantity}</span>
              </div>
            </div>
            <span className="text-xs text-slate-500 bg-slate-100 font-medium px-2 py-0.5 rounded">
              Indicative · excl. taxes/shipping
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <Link
              href={`/products/${product.slug}`}
              className="w-full text-center py-2.5 px-3 text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors flex items-center justify-center gap-1.5"
            >
              <span>Specs & Details</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
            </Link>
            <Link
              href={`/enquiry?productId=${product._id}&productName=${encodeURIComponent(product.name)}`}
              className="w-full text-center py-2.5 px-3 text-xs font-bold text-white bg-navy-900 hover:bg-navy-800 rounded-lg shadow-sm transition-colors flex items-center justify-center"
            >
              Enquire Quote
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
