'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  Search,
  Filter,
  SlidersHorizontal,
  ChevronRight,
  ChevronLeft,
  X,
  AlertCircle,
  Package,
} from 'lucide-react';
import { fetchApi } from '../../lib/api';
import { Product, Category } from '../../types';
import { ProductCard } from '../../components/products/ProductCard';

function ProductsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [retryTick, setRetryTick] = useState(0);

  // Filter & Search states
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || '');
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [stockStatus, setStockStatus] = useState(searchParams.get('stockStatus') || '');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [specificationKey, setSpecificationKey] = useState(searchParams.get('specificationKey') || '');
  const [specificationValue, setSpecificationValue] = useState(searchParams.get('specificationValue') || '');
  const [sortBy, setSortBy] = useState(searchParams.get('sortBy') || 'featured');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Load Categories & Brands
  useEffect(() => {
    async function loadMeta() {
      try {
        const [catRes, brandRes] = await Promise.all([
          fetchApi<{ categories: Category[] }>('/categories'),
          fetchApi<{ brands: string[] }>('/products/meta/brands'),
        ]);
        if (catRes?.categories) setCategories(catRes.categories);
        if (brandRes?.brands) setBrands(brandRes.brands);
      } catch (err) {
        console.error('Error fetching metadata:', err);
      }
    }
    loadMeta();
  }, []);

  // Sync url search param if changed
  useEffect(() => {
    const s = searchParams.get('search');
    if (s !== null && s !== search) {
      setSearch(s);
    }
    const c = searchParams.get('category');
    if (c !== null && c !== selectedCategory) {
      setSelectedCategory(c);
    }
  }, [searchParams]);

  // Fetch Products based on all parameters
  useEffect(() => {
    async function loadProducts() {
      setLoading(true);
      setLoadError('');
      try {
        const query = new URLSearchParams();
        if (search) query.set('search', search);
        if (selectedCategory) query.set('category', selectedCategory);
        if (selectedBrands.length > 0) query.set('brand', selectedBrands.join(','));
        if (stockStatus) query.set('stockStatus', stockStatus);
        if (minPrice) query.set('minPrice', minPrice);
        if (maxPrice) query.set('maxPrice', maxPrice);
        if (specificationKey.trim() && specificationValue.trim()) {
          query.set('specificationKey', specificationKey.trim());
          query.set('specificationValue', specificationValue.trim());
        }
        if (sortBy) query.set('sortBy', sortBy);
        query.set('page', page.toString());
        query.set('limit', '9');

        const res = await fetchApi<{
          success: boolean;
          products: Product[];
          total: number;
          totalPages: number;
        }>(`/products?${query.toString()}`);

        if (res?.products) {
          setProducts(res.products);
          setTotalCount(res.total);
          setTotalPages(res.totalPages || 1);
        }
      } catch (err) {
        console.error('Error fetching products:', err);
        setLoadError('Unable to load products right now. Please try again.');
      } finally {
        setLoading(false);
      }
    }
    loadProducts();
  }, [search, selectedCategory, selectedBrands, stockStatus, minPrice, maxPrice, specificationKey, specificationValue, sortBy, page, retryTick]);

  const toggleBrand = (brand: string) => {
    setPage(1);
    if (selectedBrands.includes(brand)) {
      setSelectedBrands(selectedBrands.filter((b) => b !== brand));
    } else {
      setSelectedBrands([...selectedBrands, brand]);
    }
  };

  const clearAllFilters = () => {
    setSearch('');
    setSelectedCategory('');
    setSelectedBrands([]);
    setStockStatus('');
    setMinPrice('');
    setMaxPrice('');
    setSpecificationKey('');
    setSpecificationValue('');
    setSortBy('featured');
    setPage(1);
    router.push('/products');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-8">
      {/* Header & Breadcrumb */}
      <div>
        <nav className="flex items-center gap-2 text-xs text-slate-500 mb-3">
          <Link href="/" className="hover:text-slate-900 transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="font-semibold text-slate-800">Product Catalogue</span>
        </nav>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-navy-950">
              Retail Counter & Cash Handling Supplies
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Browse demonstration listings for cash-handling supplies. Supplier specifications and product availability are not independently verified.
            </p>
          </div>
          {/* Indicative pricing disclaimer pill */}
          <div className="text-[11px] text-slate-500 bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-lg max-w-xs">
            Notice: All wholesale prices and pack tiers shown are illustrative demonstration figures.
          </div>
        </div>
      </div>

      {/* Main Grid: Filters Sidebar + Results */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Sidebar Filters */}
        {mobileFilterOpen && (
          <button
            type="button"
            className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
            aria-label="Close product filters"
            onClick={() => setMobileFilterOpen(false)}
          />
        )}
        <aside
          id="product-filters"
          aria-label="Product search and filter options"
          className={`${mobileFilterOpen ? 'fixed inset-y-0 left-0 z-50 block w-[min(90vw,360px)] overflow-y-auto bg-slate-100 p-4 shadow-xl' : 'hidden'} space-y-6 lg:static lg:z-auto lg:block lg:w-auto lg:overflow-visible lg:bg-transparent lg:p-0 lg:shadow-none`}
        >
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Filter className="w-4 h-4 text-navy-800" />
                <span>Filter Supplies</span>
              </h3>
              <div className="flex items-center gap-3">
                {(search || selectedCategory || selectedBrands.length > 0 || stockStatus || minPrice || maxPrice || specificationKey || specificationValue) && (
                  <button
                    onClick={clearAllFilters}
                    className="text-xs text-sky-700 hover:text-sky-900 font-semibold"
                  >
                    Clear All
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  className="lg:hidden p-1 text-slate-500 hover:text-slate-900"
                  aria-label="Close product filters"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Keyword Search */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Search Keyword
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Pen, Bands, SKU, VOID..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md focus:bg-white focus:outline-none focus:ring-1 focus:ring-navy-800"
                />
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              </div>
            </div>

            {/* Category Filter */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Product Category
              </label>
              <div className="space-y-1">
                <button
                  onClick={() => {
                    setSelectedCategory('');
                    setPage(1);
                  }}
                  className={`w-full text-left px-2.5 py-1.5 text-xs rounded-md font-medium transition-colors ${
                    selectedCategory === ''
                      ? 'bg-navy-900 text-white font-bold'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  All Categories ({categories.reduce((acc, c) => acc + (c.productCount || 0), 0)})
                </button>
                {categories.map((c) => (
                  <button
                    key={c._id}
                    onClick={() => {
                      setSelectedCategory(c.slug);
                      setPage(1);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 text-xs rounded-md font-medium transition-colors flex items-center justify-between ${
                      selectedCategory === c.slug
                        ? 'bg-navy-900 text-white font-bold'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <span className="truncate pr-1">{c.name}</span>
                    <span className="text-[10px] opacity-75">({c.productCount || 0})</span>
                  </button>
                ))}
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
                    <label
                      key={b}
                      className="flex items-center text-xs text-slate-700 cursor-pointer hover:text-slate-900"
                    >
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
                Stock Status
              </label>
              <select
                value={stockStatus}
                onChange={(e) => {
                  setStockStatus(e.target.value);
                  setPage(1);
                }}
                className="w-full text-xs p-2 bg-slate-50 border border-slate-300 rounded-md focus:bg-white focus:outline-none"
              >
                <option value="">All Stock Levels</option>
                <option value="in_stock">In Stock Only</option>
                <option value="low_stock">Low Stock</option>
                <option value="made_to_order">Made to Order</option>
                <option value="unverified">Availability Unverified</option>
              </select>
            </div>

            {/* Price Filter */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Price Range (INR)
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

        {/* Products Results Column */}
        <div className="lg:col-span-3 space-y-6">
          {/* Top Bar with Sort & Counts */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 shadow-sm">
            <div className="text-sm text-slate-600">
              Showing <strong className="text-slate-900">{products.length}</strong> of{' '}
              <strong className="text-slate-900">{totalCount}</strong> products
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileFilterOpen(!mobileFilterOpen)}
                aria-expanded={mobileFilterOpen}
                aria-controls="product-filters"
                className="lg:hidden flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-md"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Filters</span>
              </button>

              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">Sort:</span>
                <select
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
              {[1, 2, 3, 4, 5, 6].map((i) => (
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
                No matching products found
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                We couldn&apos;t find any products matching your search or active filters.
              </p>
              <button
                onClick={clearAllFilters}
                className="px-4 py-2 bg-navy-900 text-white rounded-lg text-xs font-semibold hover:bg-navy-800 transition-colors"
              >
                Reset All Filters
              </button>
            </div>
          )}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200 pt-6">
              <button
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page <= 1}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>

              <div className="text-xs font-medium text-slate-600">
                Page <span className="font-bold text-slate-900">{page}</span> of{' '}
                <span className="font-bold text-slate-900">{totalPages}</span>
              </div>

              <button
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page >= totalPages}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40 transition-colors"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-16 text-center text-slate-500">
        Loading product catalogue...
      </div>
    }>
      <ProductsContent />
    </Suspense>
  );
}
