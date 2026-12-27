'use client';

import React, { useState, useEffect } from 'react';
import {
  Package,
  Plus,
  Search,
  Edit2,
  Trash2,
  X,
  Check,
  AlertCircle,
  Eye,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Upload,
  FileSpreadsheet,
  Download,
} from 'lucide-react';
import { fetchApi, resolveApiAssetUrl } from '../../../lib/api';
import { Product, Category, ProductStatus, StockStatus } from '../../../types';
import { StockBadge } from '../../../components/ui/Badge';
import { formatINR } from '../../../lib/market';
import { buildAdminProductPayload, PRODUCT_CSV_TEMPLATE } from '../../../lib/adminProducts';

interface CsvImportPreview {
  rowCount: number;
  products: Array<{ row: number; name: string; sku: string; status: string }>;
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Modal / Form state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [sku, setSku] = useState('');
  const [vendorReference, setVendorReference] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState<number | ''>('');
  const [packQuantity, setPackQuantity] = useState('Box of 10');
  const [minOrderQuantity, setMinOrderQuantity] = useState(1);
  const [stockStatus, setStockStatus] = useState<StockStatus>('in_stock');
  const [productStatus, setProductStatus] = useState<ProductStatus>('draft');
  const [isFeatured, setIsFeatured] = useState(false);
  const [images, setImages] = useState<string[]>([]);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [specifications, setSpecifications] = useState<Array<{ key: string; value: string }>>([]);

  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvPreview, setCsvPreview] = useState<CsvImportPreview | null>(null);
  const [csvError, setCsvError] = useState('');
  const [csvBusy, setCsvBusy] = useState(false);

  // Load Categories & Products
  const loadData = async () => {
    setLoading(true);
    setPageError('');
    try {
      const catRes = await fetchApi<{ categories: Category[] }>('/categories?includeInactive=true');
      if (catRes?.categories) setCategories(catRes.categories);

      const query = new URLSearchParams();
      if (search) query.set('search', search);
      if (selectedCategory) query.set('category', selectedCategory);
      query.set('status', 'all');
      query.set('page', page.toString());
      query.set('limit', '10');

      const prodRes = await fetchApi<{ products: Product[]; totalPages: number }>(
        `/products?${query.toString()}`
      );
      if (prodRes?.products) {
        setProducts(prodRes.products);
        setTotalPages(prodRes.totalPages || 1);
      }
    } catch (err) {
      setPageError(err instanceof Error ? err.message : 'Unable to load admin products.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [search, selectedCategory, page]);

  const handleOpenAdd = () => {
    setEditingProduct(null);
    setName('');
    setBrand('');
    setSku('');
    setVendorReference('');
    setCategoryId(categories[0]?._id || '');
    setShortDescription('');
    setDescription('');
    setPrice('');
    setPackQuantity('');
    setMinOrderQuantity(1);
    setStockStatus('unverified');
    setProductStatus('draft');
    setIsFeatured(false);
    setImages([]);
    setNewImageUrl('');
    setSpecifications([]);
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (p: Product) => {
    setEditingProduct(p);
    setName(p.name);
    setBrand(p.brand);
    setSku(p.sku);
    setVendorReference(p.vendorReference || '');
    setCategoryId(typeof p.category === 'object' ? p.category._id : p.category);
    setShortDescription(p.shortDescription);
    setDescription(p.description);
    setPrice(p.price ?? '');
    setPackQuantity(p.packQuantity);
    setMinOrderQuantity(p.minOrderQuantity);
    setStockStatus(p.stockStatus);
    setProductStatus(p.status || 'active');
    setIsFeatured(p.isFeatured);
    setImages(p.images || []);
    setNewImageUrl('');

    const specsArr = Object.entries(p.specifications || {}).map(([key, value]) => ({
      key,
      value,
    }));
    setSpecifications(specsArr);
    setFormError('');
    setIsModalOpen(true);
  };

  const handleAddSpecRow = () => {
    setSpecifications([...specifications, { key: '', value: '' }]);
  };

  const handleRemoveSpecRow = (idx: number) => {
    setSpecifications(specifications.filter((_, i) => i !== idx));
  };

  const handleSpecChange = (idx: number, field: 'key' | 'value', text: string) => {
    const updated = [...specifications];
    updated[idx][field] = text;
    setSpecifications(updated);
  };

  const handleUploadImage = async (file: File | undefined) => {
    if (!file) return;
    setIsUploadingImage(true);
    setFormError('');
    try {
      const body = new FormData();
      body.append('image', file);
      const response = await fetchApi<{ imageUrl: string }>('/admin/product-images', {
        method: 'POST',
        body,
      });
      setImages((current) => [...current, response.imageUrl]);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleAddImageUrl = () => {
    const url = newImageUrl.trim();
    if (!url) return;
    setImages((current) => current.includes(url) ? current : [...current, url]);
    setNewImageUrl('');
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setFormError('');

    try {
      const payload = buildAdminProductPayload({
        name,
        brand,
        sku,
        vendorReference,
        category: categoryId,
        shortDescription,
        description,
        price: Number(price),
        packQuantity,
        minOrderQuantity: Number(minOrderQuantity),
        stockStatus,
        status: productStatus,
        isFeatured,
        images,
        specifications,
      });

      if (editingProduct) {
        await fetchApi(`/products/${editingProduct._id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await fetchApi('/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }

      setIsModalOpen(false);
      await loadData();
    } catch (err: any) {
      setFormError(err.message || 'Failed to save product details.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDownloadCsvTemplate = () => {
    const template = new Blob([PRODUCT_CSV_TEMPLATE], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(template);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'vendor-products-template.csv';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const uploadCsv = async (confirm: boolean) => {
    if (!csvFile) {
      setCsvError('Choose a CSV file first.');
      return;
    }
    setCsvBusy(true);
    setCsvError('');
    try {
      const body = new FormData();
      body.append('file', csvFile);
      const query = confirm ? 'confirm=true' : 'dryRun=true';
      const response = await fetchApi<{ preview?: CsvImportPreview; importedCount?: number }>(
        `/admin/products/import?${query}`,
        { method: 'POST', body }
      );
      if (confirm) {
        setCsvPreview(null);
        setCsvFile(null);
        await loadData();
      } else {
        setCsvPreview(response.preview || null);
      }
    } catch (err) {
      const details =
        typeof err === 'object' && err !== null && 'errors' in err && Array.isArray(err.errors)
          ? err.errors.map((item: any) => {
              if (typeof item === 'string') return item;
              if (item && typeof item.row === 'number') return `Row ${item.row}: ${item.message}`;
              if (item && typeof item.field === 'string') return `${item.field}: ${item.message}`;
              return item?.message || 'Invalid value';
            }).join(' ')
          : '';
      setCsvError(
        `${err instanceof Error ? err.message : 'CSV operation failed.'}${details ? ` ${details}` : ''}`
      );
      if (confirm) setCsvPreview(null);
    } finally {
      setCsvBusy(false);
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete "${name}"? This action cannot be undone.`)) {
      return;
    }

    try {
      await fetchApi(`/products/${id}`, { method: 'DELETE' });
      await loadData();
    } catch (err: any) {
      alert(`Delete error: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Add Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-950">Product Management</h1>
          <p className="text-xs text-slate-500 mt-1">
            Create, update specifications, adjust wholesale pricing, and manage inventory states.
          </p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-navy-900 hover:bg-navy-800 text-white rounded-lg text-xs font-bold shadow-sm transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Product Supply</span>
        </button>
      </div>

      {pageError ? (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          {pageError}
        </div>
      ) : null}

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold text-navy-950">
              <FileSpreadsheet className="h-4 w-4" />
              Vendor CSV import
            </h2>
            <p className="mt-1 max-w-3xl text-xs text-slate-600">
              Imports create new vendor records only. Review a dry-run preview before confirming;
              existing SKU or product URL conflicts are never overwritten. Rows default to Draft.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadCsvTemplate}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            Download CSV template
          </button>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <input
            aria-label="Select vendor products CSV"
            type="file"
            accept=".csv,text/csv"
            onChange={(event) => {
              setCsvFile(event.target.files?.[0] || null);
              setCsvPreview(null);
              setCsvError('');
            }}
            className="max-w-full text-xs text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-xs file:font-semibold"
          />
          <button
            type="button"
            onClick={() => void uploadCsv(false)}
            disabled={!csvFile || csvBusy}
            className="rounded-lg bg-navy-900 px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
          >
            {csvBusy && !csvPreview ? 'Validating...' : 'Validate and preview'}
          </button>
          {csvPreview ? (
            <button
              type="button"
              onClick={() => void uploadCsv(true)}
              disabled={csvBusy}
              className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
            >
              {csvBusy ? 'Importing...' : `Confirm import (${csvPreview.rowCount})`}
            </button>
          ) : null}
        </div>
        <p className="mt-2 text-[11px] text-slate-500">
          CSV specifications and image lists use JSON cells; image uploads are limited to JPEG, PNG,
          and WebP in local development. Persistent production storage is not configured.
        </p>
        {csvError ? <p role="alert" className="mt-3 text-xs text-rose-700">{csvError}</p> : null}
        {csvPreview ? (
          <div role="status" className="mt-3 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-900">
            <p className="font-bold">{csvPreview.rowCount} rows validated. No records have been written yet.</p>
            <ul className="mt-2 space-y-1">
              {csvPreview.products.slice(0, 5).map((product) => (
                <li key={`${product.row}-${product.sku}`}>
                  Row {product.row}: {product.name} · {product.sku} · {product.status}
                </li>
              ))}
            </ul>
            {csvPreview.products.length > 5 ? (
              <p className="mt-1">And {csvPreview.products.length - 5} more validated rows.</p>
            ) : null}
          </div>
        ) : null}
      </section>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, SKU, brand..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:ring-1 focus:ring-navy-800"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        </div>

        <div className="w-full sm:w-auto flex items-center gap-3">
          <select
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value);
              setPage(1);
            }}
            className="w-full sm:w-60 text-xs p-2 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Product Details</th>
                <th className="py-3 px-4">SKU & Category</th>
                <th className="py-3 px-4">Indicative Price</th>
                <th className="py-3 px-4">Pack Info</th>
                <th className="py-3 px-4">Availability</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    Loading product catalogue...
                  </td>
                </tr>
              ) : products.length > 0 ? (
                products.map((product) => (
                  <tr key={product._id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 max-w-xs">
                      <div className="flex items-center gap-3">
                        {product.images?.[0] ? (
                          <img
                            src={resolveApiAssetUrl(product.images[0])}
                            alt={product.name}
                            className="w-10 h-10 rounded-lg object-cover border border-slate-200 flex-shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center flex-shrink-0">
                            <Package className="w-5 h-5 text-slate-400" aria-label="Product image pending" />
                          </div>
                        )}
                        <div>
                          <div className="font-bold text-slate-900 truncate max-w-[200px]">
                            {product.name}
                          </div>
                          <div className="text-[11px] text-slate-500">{product.brand}</div>
                          <div className={`text-[10px] font-semibold ${product.dataOrigin === 'demo' ? 'text-amber-700' : 'text-slate-500'}`}>
                            {product.dataOrigin === 'demo'
                              ? 'MOCK DATA'
                              : product.dataOrigin === 'vendor'
                                ? 'Vendor record'
                                : 'Source unverified'}
                          </div>
                          <div className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
                            {product.status || 'active'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-mono text-slate-700 font-semibold">{product.sku}</div>
                      <div className="text-[11px] text-slate-500">
                        {typeof product.category === 'object' ? product.category.name : 'Category'}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900">
                      {product.priceAvailable === false || product.currency !== 'INR'
                        ? 'Price on request'
                        : formatINR(product.price)}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      <div>{product.packQuantity}</div>
                      <div className="text-[10px] text-slate-400">MOQ: {product.minOrderQuantity}</div>
                    </td>
                    <td className="py-3 px-4">
                      <StockBadge status={product.stockStatus} />
                    </td>
                    <td className="py-3 px-4 text-right space-x-1">
                      <button
                        onClick={() => handleOpenEdit(product)}
                        className="p-1.5 text-slate-500 hover:text-navy-900 hover:bg-slate-100 rounded-md transition-colors"
                        title="Edit product"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteProduct(product._id, product.name)}
                        className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                        title="Delete product"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No products found matching the criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-200 flex items-center justify-between text-xs">
            <button
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page <= 1}
              className="px-3 py-1.5 border border-slate-300 rounded-md disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-slate-600">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              disabled={page >= totalPages}
              className="px-3 py-1.5 border border-slate-300 rounded-md disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 sm:p-8 space-y-6 shadow-2xl my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-lg">
                {editingProduct ? 'Edit Product Supply' : 'Add New Cash Supply Product'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-md"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Product Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Brand Manufacturer *
                  </label>
                  <input
                    type="text"
                    required
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    SKU Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg font-mono focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Vendor Reference
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={vendorReference}
                    onChange={(e) => setVendorReference(e.target.value)}
                    placeholder="Supplier catalogue or part number"
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Category Division *
                  </label>
                  <select
                    required
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none"
                  >
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Stock Availability *
                  </label>
                  <select
                    value={stockStatus}
                    onChange={(e) => setStockStatus(e.target.value as StockStatus)}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none"
                  >
                    <option value="in_stock">In Stock</option>
                    <option value="low_stock">Low Stock</option>
                    <option value="made_to_order">Made to Order</option>
                    <option value="out_of_stock">Out of Stock</option>
                    <option value="unverified">Availability Unverified</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Indicative price (INR) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Pack Quantity Label *
                  </label>
                  <input
                    type="text"
                    required
                    value={packQuantity}
                    onChange={(e) => setPackQuantity(e.target.value)}
                    placeholder="e.g. Box of 100 Bags"
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Product Images
                  </label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="url"
                      value={newImageUrl}
                      onChange={(e) => setNewImageUrl(e.target.value)}
                      placeholder="https://supplier.example/product-image.jpg"
                      className="min-w-0 flex-1 text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddImageUrl}
                      disabled={!newImageUrl.trim()}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold disabled:opacity-50"
                    >
                      Add image URL
                    </button>
                    <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200">
                      <Upload className="h-4 w-4" />
                      {isUploadingImage ? 'Uploading...' : 'Upload image'}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        disabled={isUploadingImage}
                        onChange={(event) => {
                          void handleUploadImage(event.target.files?.[0]);
                          event.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    JPEG, PNG, or WebP up to 5 MB. Local uploads are development-only; production
                    image storage awaits approval of a persistent provider.
                  </p>
                  {images.length ? (
                    <ul className="mt-3 space-y-2">
                      {images.map((image, index) => (
                        <li key={`${image}-${index}`} className="flex items-center gap-3 rounded-lg border border-slate-200 p-2">
                          <img
                            src={resolveApiAssetUrl(image)}
                            alt={`Product image ${index + 1}`}
                            className="h-12 w-12 rounded object-cover"
                          />
                          <span className="min-w-0 flex-1 break-all text-[11px] text-slate-600">{image}</span>
                          <button
                            type="button"
                            onClick={() => setImages((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                            className="text-xs font-semibold text-rose-700"
                            aria-label={`Remove product image ${index + 1}`}
                          >
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-[11px] text-slate-500">No verified product images have been added.</p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Short Description *
                  </label>
                  <input
                    type="text"
                    required
                    value={shortDescription}
                    onChange={(e) => setShortDescription(e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Full Commercial & Usage Description *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Product Publication Status
                  </label>
                  <select
                    value={productStatus}
                    onChange={(e) => setProductStatus(e.target.value as ProductStatus)}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg"
                  >
                    <option value="draft">Draft — not public</option>
                    <option value="active">Active — visible in catalogue</option>
                    <option value="archived">Archived — not public</option>
                  </select>
                </div>
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  Feature this product in the catalogue
                </label>
              </div>

              {/* Dynamic Technical Specifications Editor */}
              <div className="pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Technical Specifications Matrix
                  </label>
                  <button
                    type="button"
                    onClick={handleAddSpecRow}
                    className="text-xs font-semibold text-sky-700 hover:text-sky-900"
                  >
                    + Add Parameter Row
                  </button>
                </div>

                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {specifications.map((spec, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Key (e.g. Dimensions)"
                        value={spec.key}
                        onChange={(e) => handleSpecChange(idx, 'key', e.target.value)}
                        className="w-1/2 text-xs p-2 bg-slate-50 border border-slate-300 rounded-md"
                      />
                      <input
                        type="text"
                        placeholder="Value (e.g. 9 x 12)"
                        value={spec.value}
                        onChange={(e) => handleSpecChange(idx, 'value', e.target.value)}
                        className="w-1/2 text-xs p-2 bg-slate-50 border border-slate-300 rounded-md"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveSpecRow(idx)}
                        className="p-1.5 text-slate-400 hover:text-rose-600"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving || isUploadingImage}
                  className="px-6 py-2 bg-navy-900 hover:bg-navy-800 disabled:opacity-50 text-white rounded-lg text-xs font-bold shadow-sm"
                >
                  {isSaving ? 'Saving Product...' : editingProduct ? 'Update Product' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
