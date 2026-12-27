import { apiRequest } from '../api/client';
import { PaginatedProductsResponse, Product, ProductQueryParams } from '../../types';

export const productService = {
  list(params: ProductQueryParams = {}, signal?: AbortSignal) {
    const query = new URLSearchParams();
    if (params.search?.trim()) query.set('search', params.search.trim());
    if (params.category?.trim()) query.set('category', params.category.trim());
    if (params.brand?.trim()) query.set('brand', params.brand.trim());
    if (params.minPrice?.trim()) query.set('minPrice', params.minPrice.trim());
    if (params.maxPrice?.trim()) query.set('maxPrice', params.maxPrice.trim());
    if (params.specificationKey?.trim() && params.specificationValue?.trim()) {
      query.set('specificationKey', params.specificationKey.trim());
      query.set('specificationValue', params.specificationValue.trim());
    }
    if (params.stockStatus?.trim()) query.set('stockStatus', params.stockStatus.trim());
    if (params.isFeatured !== undefined) query.set('isFeatured', String(params.isFeatured));
    if (params.sortBy) query.set('sortBy', params.sortBy);
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));

    const qs = query.toString();
    return apiRequest<PaginatedProductsResponse>(`/products${qs ? `?${qs}` : ''}`, {
      method: 'GET',
      skipAuth: true,
      signal,
    });
  },

  getByIdOrSlug(idOrSlug: string, signal?: AbortSignal) {
    return apiRequest<{ success: boolean; product: Product }>(
      `/products/${encodeURIComponent(idOrSlug)}`,
      {
        method: 'GET',
        skipAuth: true,
        signal,
      }
    );
  },

  getBrands(category?: string, signal?: AbortSignal) {
    const qs = category ? `?category=${encodeURIComponent(category)}` : '';
    return apiRequest<{ success: boolean; brands: string[] }>(`/products/meta/brands${qs}`, {
      method: 'GET',
      skipAuth: true,
      signal,
    });
  },

  checkHealth(signal?: AbortSignal) {
    return apiRequest<{ status: string; database: string; timestamp: string; service: string }>(
      '/health',
      {
        method: 'GET',
        skipAuth: true,
        retries: 0,
        timeoutMs: 8000,
        signal,
      }
    );
  },
};
