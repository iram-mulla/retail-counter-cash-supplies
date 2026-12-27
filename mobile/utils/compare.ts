import { Product } from '../types';

/**
 * Collects all unique specification keys across the compared products and flags
 * whether values differ across the selected items so the UI can highlight differences.
 */
export interface ComparisonSpecRow {
  key: string;
  values: (string | null)[];
  hasDifference: boolean;
}

export function buildComparisonSpecRows(products: Product[]): ComparisonSpecRow[] {
  const seen = new Set<string>();
  const orderedKeys: string[] = [];

  for (const product of products) {
    const specs = product.specifications || {};
    for (const key of Object.keys(specs)) {
      if (!seen.has(key)) {
        seen.add(key);
        orderedKeys.push(key);
      }
    }
  }

  return orderedKeys.map((key) => {
    const values = products.map((product) => {
      const val = product.specifications?.[key];
      return val !== undefined && val !== '' ? String(val) : null;
    });
    const normalized = new Set(values.map((v) => (v ?? '').trim().toLowerCase()));
    return {
      key,
      values,
      hasDifference: products.length > 1 && normalized.size > 1,
    };
  });
}

export function hasFieldDifference(values: (string | number | null | undefined)[]): boolean {
  if (values.length <= 1) return false;
  const set = new Set(values.map((v) => String(v ?? '').trim().toLowerCase()));
  return set.size > 1;
}
