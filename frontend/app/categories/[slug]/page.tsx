'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ShieldCheck,
  Layers,
  FileText,
  Lock,
  ChevronRight,
  ChevronLeft,
  Filter,
  Search,
  SlidersHorizontal,
  X,
  AlertCircle,
} from 'lucide-react';
import { fetchApi } from '../../../lib/api';
import {
  CATEGORY_STOCK_OPTIONS,
  buildCategoryProductQuery,
  getStockEmptyStateHint,
} from '../../../lib/categoryStockFilter';
import { Product, Category } from '../../../types';
import { ProductCard } from '../../../components/products/ProductCard';

export default function CategoryDetailPage() {
  const params = useParams();
  const slug = params.slug as string;

  const [category, setCategory] = useState<Category | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [retryTick, setRetryTick] = useState(0);

  // Filters state
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [stockStatus, setStockStatus] = useState<string>('');
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('featured');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [specificationKey, setSpecificationKey] = useState('');
  const [specificationValue, setSpecificationValue] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Load category details and brand metadata
  useEffect(() => {
    async function loadCategoryMeta() {
      try {
        const [catRes, brandRes] = await Promise.all([
          fetchApi<{ success: boolean; category: Category }>(`/categories/${slug}`),
          fetchApi<{ success: boolean; brands: string[] }>(`/products/meta/brands?category=${slug}`),
        ]);
        if (catRes?.category) setCategory(catRes.category);
        if (brandRes?.brands) setBrands(brandRes.brands);
      } catch (err) {
        console.error('Error loading category:', err);
      }
    }
    loadCategoryMeta();
  }, [slug]);

  // Load products based on filters
  useEffect(() => {
    async function loadFilteredProducts() {
      setLoading(true);
      setLoadError('');
      try {
        const queryParams = buildCategoryProductQuery({
          slug,
          searchQuery,
          selectedBrands,
          stockStatus,
          minPrice,
          maxPrice,
          specificationKey,
          specificationValue,
          sortBy,
          page,
          limit: 9,
        });

        const res = await fetchApi<{ success: boolean; products: Product[]; total: number; totalPages: number }>(
          `/products?${queryParams.toString()}`
        );
        if (res?.products) {
          setProducts(res.products);
          setTotalCount(res.total);
          setTotalPages(res.totalPages || 1);
        }
      } catch (err) {
        console.error('Error loading category products:', err);
        setLoadError('Unable to load products in this category right now. Please try again.');
      } finally {
        setLoading(false);
      }
    }
    loadFilteredProducts();
  }, [slug, selectedBrands, stockStatus, minPrice, maxPrice, sortBy, searchQuery, specificationKey, specificationValue, page, retryTick]);

  const toggleBrand = (brand: string) => {
    setPage(1);
    if (selectedBrands.includes(brand)) {
      setSelectedBrands(selectedBrands.filter((b) => b !== brand));
    } else {
      setSelectedBrands([...selectedBrands, brand]);
    }
  };

  const clearFilters = () => {
    setSelectedBrands([]);
    setStockStatus('');
    setMinPrice('');
    setMaxPrice('');
    setSpecificationKey('');
    setSpecificationValue('');
    setSearchQuery('');
    setSortBy('featured');
    setPage(1);
  };

  const getCategoryIcon = (s: string) => {
    switch (s) {
      case 'counterfeit-detector-pens':
        return ShieldCheck;
      case 'money-counting-bands':
        return Layers;
      case 'duplicate-slip-books':
        return FileText;
      case 'tamper-evident-deposit-bags':
        return Lock;
      default:
        return ShieldCheck;
    }
  };

  const IconComp = getCategoryIcon(slug);

  useEffect(() => {
    setPage(1);
  }, [slug]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-8">
      {/* Breadcrumb Navigation */}
      <nav className="flex items-center gap-2 text-xs text-slate-500">
        <Link href="/" className="hover:text-slate-900 transition-colors">
          Home
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <Link href="/products" className="hover:text-slate-900 transition-colors">
          Supplies Catalogue
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="font-semibold text-slate-800 truncate">
          {category?.name || slug}
        </span>
      </nav>

      {/* Category Header Banner */}
      <div className="bg-navy-950 text-white rounded-2xl p-6 sm:p-10 border border-navy-900 relative overflow-hidden shadow-sm">
        <div className="max-w-3xl relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-navy-800 text-sky-400 text-xs font-semibold mb-3">
            <IconComp className="w-3.5 h-3.5" />
            <span>Product Division</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
            {category?.name || 'Cash Handling Supplies'}
          </h1>
          <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
            {category?.description || 'Browse professional-grade commercial supplies designed for cashiers, retail front desks, and banking vaults.'}
          </p>
        </div>
      </div>

      {/* Main Catalog View: Sidebar Filters + Products Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Desktop Filter Sidebar */}
        {mobileFilterOpen && (
          <button
            type="button"
            className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
            aria-label="Close category filters"
            onClick={() => setMobileFilterOpen(false)}
          />
        )}
        <aside
          id="category-filters"
          aria-label="Category product filters"
          className={`${mobileFilterOpen ? 'fixed inset-y-0 left-0 z-50 block w-[min(90vw,360px)] overflow-y-auto bg-slate-100 p-4 shadow-xl' : 'hidden'} space-y-6 lg:static lg:z-auto lg:block lg:w-auto lg:overflow-visible lg:bg-transparent lg:p-0 lg:shadow-none`}
        >
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Filter className="w-4 h-4 text-navy-800" />
                <span>Filter Supplies</span>
              </h2>
              <div className="flex items-center gap-3">
                {(selectedBrands.length > 0 || stockStatus || minPrice || maxPrice || searchQuery || specificationKey || specificationValue) && (
                  <button
                    onClick={clearFilters}
                    className="text-xs text-sky-700 hover:text-sky-900 font-semibold"
                  >
                    Clear All
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  className="lg:hidden p-1 text-slate-500 hover:text-slate-900"
                  aria-label="Close category filters"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Keyword Search */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Search in Division
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Filter by title, SKU..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md focus:bg-white focus:outline-none focus:ring-1 focus:ring-navy-800"
                />
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              </div>
            </div>

            {/* Brand Filter */}
            {brands.length > 0 && (
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Brand Manufacturer
                </label>
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {brands.map((b) => (
                    <label key={b} className="flex items-center text-xs text-slate-700 cursor-pointer hover:text-slate-900">
                      <input
                        type="checkbox"
                        checked={selectedBrands.includes(b)}
                        onChange={() => toggleBrand(b)}
                        className="rounded border-slate-300 text-navy-900 focus:ring-navy-800 mr-2"
                      />
                      <span>{b}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Availability Filter */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Stock Availability
              </label>
              <select
                aria-label="Stock availability"
                value={stockStatus}
                onChange={(e) => {
                  setStockStatus(e.target.value);
                  setPage(1);
                }}
                className="w-full text-xs p-2 bg-slate-50 border border-slate-300 rounded-md focus:bg-white focus:outline-none"
              >
                {CATEGORY_STOCK_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Price Filter */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Indicative Price (INR)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  placeholder="Min ₹"
                  value={minPrice}
                  onChange={(e) => {
                    setMinPrice(e.target.value);
                    setPage(1);
                  }}
                  className="w-full text-xs p-2 bg-slate-50 border border-slate-300 rounded-md focus:bg-white focus:outline-none"
                />
                <input
                  type="number"
                  placeholder="Max ₹"
                  value={maxPrice}
                  onChange={(e) => {
                    setMaxPrice(e.target.value);
                    setPage(1);
                  }}
                  className="w-full text-xs p-2 bg-slate-50 border border-slate-300 rounded-md focus:bg-white focus:outline-none"
                />
              </div>
            </div>
            <div className="space-y-2 border-t border-slate-100 pt-4">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Product Specification
              </label>
              <input
                type="text"
                maxLength={100}
                value={specificationKey}
                onChange={(e) => {
                  setSpecificationKey(e.target.value);
                  setPage(1);
                }}
                placeholder="Field (e.g. Material)"
                aria-label="Specification field"
                className="w-full text-xs p-2 bg-slate-50 border border-slate-300 rounded-md focus:bg-white focus:outline-none"
              />
              <input
                type="text"
                maxLength={120}
                value={specificationValue}
                onChange={(e) => {
                  setSpecificationValue(e.target.value);
                  setPage(1);
                }}
                placeholder="Value to match"
                aria-label="Specification value"
                className="w-full text-xs p-2 bg-slate-50 border border-slate-300 rounded-md focus:bg-white focus:outline-none"
              />
              <p className="text-[11px] text-slate-500">Enter both fields to search supplier-entered specifications.</p>
            </div>
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              className="w-full lg:hidden px-4 py-2.5 bg-navy-900 text-white rounded-lg text-xs font-semibold"
            >
              Show Results
            </button>
          </div>
        </aside>

        {/* Products Listing Main Column */}
        <div className="lg:col-span-3 space-y-6">
          {/* Controls Bar: Count, Sort, Mobile Filter Trigger */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 shadow-sm">
            <div className="text-sm text-slate-600">
              Showing <strong className="text-slate-900">{products.length}</strong> of{' '}
              <strong className="text-slate-900">{totalCount}</strong> items in this category
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileFilterOpen(!mobileFilterOpen)}
                aria-expanded={mobileFilterOpen}
                aria-controls="category-filters"
                className="lg:hidden flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-md"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Filters</span>
              </button>

              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">Sort:</span>
                <select
                  aria-label="Sort products"
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value);
                    setPage(1);
                  }}
                  className="text-xs font-medium p-1.5 bg-slate-50 border border-slate-300 rounded-md focus:bg-white focus:outline-none"
                >
                  <option value="featured">Featured First</option>
                  <option value="newest">Newest First</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="name-asc">Alphabetical (A-Z)</option>
                </select>
              </div>
            </div>
          </div>

          {loadError ? (
            <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800 flex items-center justify-between gap-3">
              <span>{loadError}</span>
              <button
                type="button"
                onClick={() => setRetryTick((tick) => tick + 1)}
                className="shrink-0 rounded-md border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100"
              >
                Retry
              </button>
            </div>
          ) : null}

          {/* Product Cards Grid */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-96 rounded-xl bg-slate-200 animate-pulse" />
              ))}
            </div>
          ) : products.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center max-w-lg mx-auto">
              <AlertCircle className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <h3 className="font-bold text-slate-800 text-base mb-1">
                No matching supplies found
              </h3>
              <p className="text-xs text-slate-500 mb-2">
                No products matched the selected filters. Try resetting the filter criteria.
              </p>
              {!loading && !loadError && getStockEmptyStateHint(stockStatus) ? (
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-md p-2.5 mb-4 text-left">
                  {getStockEmptyStateHint(stockStatus)}
                </p>
              ) : null}
              <div className="flex flex-wrap items-center justify-center gap-2">
                {stockStatus ? (
                  <button
                    type="button"
                    onClick={() => {
                      setStockStatus('');
                      setPage(1);
                    }}
                    className="px-4 py-2 bg-sky-700 text-white rounded-lg text-xs font-semibold hover:bg-sky-800 transition-colors"
                  >
                    Show All Stock Levels
                  </button>
                ) : null}
                <button
                  onClick={clearFilters}
                  className="px-4 py-2 bg-navy-900 text-white rounded-lg text-xs font-semibold hover:bg-navy-800 transition-colors"
                >
                  Reset All Filters
                </button>
              </div>
            </div>
          )}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200 pt-6">
              <button
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page <= 1}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </button>
              <span className="text-xs font-medium text-slate-600">Page {page} of {totalPages}</span>
              <button
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page >= totalPages}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg disabled:opacity-40"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
