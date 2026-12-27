export const CATEGORY_STOCK_OPTIONS = [
  { value: '', label: 'All Stock Levels' },
  { value: 'in_stock', label: 'In Stock Only' },
  { value: 'low_stock', label: 'Low Stock' },
  { value: 'made_to_order', label: 'Made to Order' },
  { value: 'unverified', label: 'Availability Unverified' },
] as const;

export type CategoryStockValue = (typeof CATEGORY_STOCK_OPTIONS)[number]['value'];

export interface CategoryProductQueryFilters {
  slug: string;
  searchQuery?: string;
  selectedBrands?: string[];
  stockStatus?: string;
  minPrice?: string;
  maxPrice?: string;
  specificationKey?: string;
  specificationValue?: string;
  sortBy?: string;
  page?: number;
  limit?: number;
}

/** Builds the exact GET /api/products query used by the category stock filter. */
export function buildCategoryProductQuery(filters: CategoryProductQueryFilters): URLSearchParams {
  const queryParams = new URLSearchParams();
  queryParams.set('category', filters.slug);
  if (filters.searchQuery) queryParams.set('search', filters.searchQuery);
  if (filters.selectedBrands && filters.selectedBrands.length > 0) {
    queryParams.set('brand', filters.selectedBrands.join(','));
  }
  if (filters.stockStatus) queryParams.set('stockStatus', filters.stockStatus);
  if (filters.minPrice) queryParams.set('minPrice', filters.minPrice);
  if (filters.maxPrice) queryParams.set('maxPrice', filters.maxPrice);
  if (filters.specificationKey?.trim() && filters.specificationValue?.trim()) {
    queryParams.set('specificationKey', filters.specificationKey.trim());
    queryParams.set('specificationValue', filters.specificationValue.trim());
  }
  if (filters.sortBy) queryParams.set('sortBy', filters.sortBy);
  queryParams.set('page', (filters.page ?? 1).toString());
  queryParams.set('limit', (filters.limit ?? 9).toString());
  return queryParams;
}

/**
 * Explains a legitimate zero-result stock filter without hardcoding or
 * inventing product results. Demo stock statuses are illustrative mock data,
 * not supplier confirmations, and other active filters may also narrow results.
 */
export function getStockEmptyStateHint(stockStatus: string): string {
  const option = CATEGORY_STOCK_OPTIONS.find((item) => item.value === stockStatus);
  if (!option || !option.value) return '';
  if (option.value === 'unverified') {
    return `No products in this view are marked "${option.label}". Demo availability statuses are illustrative mock data rather than supplier-confirmed stock, and other active filters may also narrow results. Choose "All Stock Levels" or adjust the other filters.`;
  }
  return `No products in this view match "${option.label}". Demo availability statuses are illustrative mock data rather than supplier-confirmed stock, and other active filters may also narrow results. Choose "All Stock Levels" or adjust the other filters.`;
}
