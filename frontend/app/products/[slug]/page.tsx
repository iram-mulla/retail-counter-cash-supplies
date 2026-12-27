'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ShieldCheck,
  ChevronRight,
  Scale,
  Check,
  Building,
  Mail,
  Truck,
  FileCheck,
  AlertCircle,
  HelpCircle,
  ArrowRight,
  Send,
} from 'lucide-react';
import { fetchApi, resolveApiAssetUrl } from '../../../lib/api';
import { Product } from '../../../types';
import { StockBadge } from '../../../components/ui/Badge';
import { useCompare } from '../../../context/CompareContext';
import { EnquiryForm } from '../../../components/enquiry/EnquiryForm';
import { formatINR } from '../../../lib/market';
import { ProductArtwork } from '../../../components/products/ProductArtwork';

export default function ProductDetailPage() {
  const params = useParams();
  const slug = params.slug as string;

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState<string>('');

  const { isInCompare, addToCompare } = useCompare();

  useEffect(() => {
    async function loadProduct() {
      setLoading(true);
      try {
        const res = await fetchApi<{ success: boolean; product: Product }>(`/products/${slug}`);
        if (res?.product) {
          setProduct(res.product);
          if (res.product.images?.length > 0) {
            setSelectedImage(res.product.images[0]);
          }
        }
      } catch (err) {
        console.error('Error fetching product:', err);
      } finally {
        setLoading(false);
      }
    }
    loadProduct();
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 animate-pulse">
          <div className="aspect-square bg-slate-200 rounded-2xl" />
          <div className="space-y-4">
            <div className="h-8 bg-slate-200 rounded w-3/4" />
            <div className="h-4 bg-slate-200 rounded w-1/2" />
            <div className="h-24 bg-slate-200 rounded" />
            <div className="h-40 bg-slate-200 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-20 text-center">
        <AlertCircle className="w-12 h-12 text-slate-400 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-slate-900 mb-2">Product Not Found</h2>
        <p className="text-sm text-slate-500 mb-6">
          The requested product item could not be retrieved from the cash handling database.
        </p>
        <Link
          href="/products"
          className="px-6 py-2.5 bg-navy-900 text-white rounded-lg text-sm font-semibold hover:bg-navy-800 transition-colors"
        >
          Return to Product Catalogue
        </Link>
      </div>
    );
  }

  const compared = isInCompare(product._id);
  const categoryName = typeof product.category === 'object' ? product.category.name : '';
  const categorySlug = typeof product.category === 'object' ? product.category.slug : '';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-10">
      {/* Breadcrumb Navigation */}
      <nav className="flex items-center gap-2 text-xs text-slate-500">
        <Link href="/" className="hover:text-slate-900 transition-colors">
          Home
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <Link href="/products" className="hover:text-slate-900 transition-colors">
          Supplies
        </Link>
        {categorySlug && (
          <>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <Link href={`/categories/${categorySlug}`} className="hover:text-slate-900 transition-colors">
              {categoryName}
            </Link>
          </>
        )}
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="font-semibold text-slate-800 truncate max-w-xs">{product.name}</span>
      </nav>

      {/* Main Product Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left: Product Images (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="aspect-square bg-slate-100 rounded-2xl border border-slate-200 overflow-hidden relative shadow-sm">
            {selectedImage || product.images?.[0] ? (
              <img
                src={resolveApiAssetUrl(selectedImage || product.images[0])}
                alt={product.name}
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <ProductArtwork category={product.category} dataOrigin={product.dataOrigin} />
            )}
            <div className="absolute top-4 left-4">
              <StockBadge status={product.stockStatus} />
            </div>
          </div>

          {/* Thumbnail Strip */}
          {product.images && product.images.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto pb-2">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImage(img)}
                  className={`w-16 h-16 rounded-xl border-2 overflow-hidden flex-shrink-0 transition-all ${
                    selectedImage === img ? 'border-navy-900 shadow-sm' : 'border-slate-200 opacity-70 hover:opacity-100'
                  }`}
                >
                  <img                   src={resolveApiAssetUrl(img)} alt={`${product.name} ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          {/* Quick Assurance Badges */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 grid grid-cols-2 gap-3 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-sky-700" />
              <span>Pack details shown where supplied</span>
            </div>
            <div className="flex items-center gap-2">
              <FileCheck className="w-4 h-4 text-emerald-700" />
              <span>Confirm suitability before purchase</span>
            </div>
          </div>
        </div>

        {/* Right: Technical Details & Actions (7 Cols) */}
        <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
          <div>
            {/* Brand, Category, SKU */}
            <div className="flex flex-wrap items-center gap-3 text-xs mb-2">
              <span className="font-bold text-sky-800 bg-sky-50 px-2.5 py-1 rounded border border-sky-100">
                {product.brand}
              </span>
              {product.dataOrigin === 'demo' && (
                <span className="font-bold text-amber-900 bg-amber-50 px-2.5 py-1 rounded border border-amber-200">
                  MOCK DATA
                </span>
              )}
              {categoryName && (
                <span className="text-slate-500">Division: {categoryName}</span>
              )}
              <span className="font-mono text-slate-400">SKU: {product.sku}</span>
            </div>

            {/* Product Title */}
            <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-950 tracking-tight leading-snug">
              {product.name}
            </h1>

            {/* Indicative Pricing Box */}
            <div className="mt-4 p-5 bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs text-slate-500 uppercase tracking-wider font-semibold">
                  Indicative Base Price (INR)
                </div>
                <div className="text-3xl font-black text-navy-950 mt-1">
                  {product.priceAvailable === false || product.currency !== 'INR'
                    ? 'Price on request'
                    : `${formatINR(product.price)} / pack`}
                </div>
                <div className="text-xs text-slate-600 mt-0.5">
                  Packaging: <strong className="text-slate-800">{product.packQuantity}</strong> (Minimum Order: {product.minOrderQuantity} pack)
                </div>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Demonstration price only. Applicable GST, shipping and other charges are not included; confirm current commercial terms before ordering.
              </p>

              <div className="sm:text-right">
                <span className="inline-block text-[11px] text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-lg max-w-xs leading-tight">
                  Illustrative demonstration wholesale pricing. Final tier quotes provided upon enquiry.
                </span>
              </div>
            </div>

            {/* Description */}
            <div className="mt-6">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                Commercial Description & Usage
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                {product.description}
              </p>
            </div>

            {/* Regulatory / Cautionary Disclaimer */}
            {product.disclaimer && (
              <div className="mt-5 p-4 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-900 leading-relaxed flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <div>
                  <strong className="font-semibold">Technical Notice: </strong>
                  {product.disclaimer}
                </div>
              </div>
            )}
          </div>

          {/* Action CTAs */}
          <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
            <Link
              href={`/enquiry?productId=${product._id}&productName=${encodeURIComponent(product.name)}`}
              className="flex-1 py-3.5 px-6 bg-navy-900 hover:bg-navy-800 text-white font-bold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 text-center"
            >
              <Send className="w-4 h-4 text-sky-400" />
              <span>Request Wholesale Pricing Quote</span>
            </Link>

            <button
              onClick={() => addToCompare(product)}
              className={`py-3.5 px-6 rounded-xl border text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                compared
                  ? 'bg-sky-50 text-sky-900 border-sky-300'
                  : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
              }`}
            >
              {compared ? <Check className="w-4 h-4 text-sky-600" /> : <Scale className="w-4 h-4 text-slate-500" />}
              <span>{compared ? 'In Comparison Matrix' : 'Add to Compare'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Technical Specifications Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
        <div>
          <h2 className="text-xl font-bold text-navy-950">
            Technical & Material Specifications
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Available listing information only; supplier specifications have not been independently verified.
          </p>
        </div>

        <div className="border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-left text-sm">
            <tbody className="divide-y divide-slate-200">
              <tr className="bg-slate-50/70">
                <td className="py-3 px-4 font-semibold text-slate-700 w-1/3">Stock Keeping Unit (SKU)</td>
                <td className="py-3 px-4 text-slate-900 font-mono">{product.sku}</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-slate-700">Brand / Manufacturer</td>
                <td className="py-3 px-4 text-slate-900">{product.brand}</td>
              </tr>
              <tr className="bg-slate-50/70">
                <td className="py-3 px-4 font-semibold text-slate-700">Pack Quantity Formulation</td>
                <td className="py-3 px-4 text-slate-900">{product.packQuantity}</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-slate-700">Minimum Order Quantity (MOQ)</td>
                <td className="py-3 px-4 text-slate-900">{product.minOrderQuantity} Units / Packs</td>
              </tr>
              <tr className="bg-slate-50/70">
                <td className="py-3 px-4 font-semibold text-slate-700">Stock Availability Status</td>
                <td className="py-3 px-4">
                  <StockBadge status={product.stockStatus} />
                </td>
              </tr>

              {/* Dynamic Category Specifications */}
              {product.specifications &&
                Object.entries(product.specifications).map(([key, value], idx) => (
                  <tr key={key} className={idx % 2 === 0 ? '' : 'bg-slate-50/70'}>
                    <td className="py-3 px-4 font-semibold text-slate-700">{key}</td>
                    <td className="py-3 px-4 text-slate-900">{value}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Embedded Quick Enquiry Card */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 sm:p-8">
        <div className="max-w-2xl mx-auto mb-6 text-center">
          <h3 className="text-xl font-bold text-navy-950">
            Enquire Directly About &quot;{product.name}&quot;
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Submit your required pack quantity and destination location for formal quotation.
          </p>
        </div>
        <EnquiryForm initialProductId={product._id} initialProductName={product.name} />
      </div>
    </div>
  );
}
