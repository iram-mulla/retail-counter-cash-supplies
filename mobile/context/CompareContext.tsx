import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { STORAGE_KEYS } from '../constants/market';
import { productService } from '../services/products/productService';
import { Product } from '../types';

export const MAX_COMPARE_PRODUCTS = 4;

interface CompareContextValue {
  compareList: Product[];
  loadingCompare: boolean;
  toggleCompare: (product: Product) => { added: boolean; limitReached: boolean };
  removeFromCompare: (productId: string) => void;
  clearCompare: () => void;
  isInCompare: (productId: string) => boolean;
}

const CompareContext = createContext<CompareContextValue | undefined>(undefined);

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const [compareList, setCompareList] = useState<Product[]>([]);
  const [loadingCompare, setLoadingCompare] = useState(true);

  const persistIds = useCallback((items: Product[]) => {
    const ids = items.map((item) => item._id);
    void SecureStore.setItemAsync(STORAGE_KEYS.COMPARE_IDS, JSON.stringify(ids)).catch(
      () => undefined
    );
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const raw = await SecureStore.getItemAsync(STORAGE_KEYS.COMPARE_IDS).catch(() => null);
        if (!raw) return;
        const ids: unknown = JSON.parse(raw);
        if (!Array.isArray(ids) || ids.length === 0) return;

        const loaded = await Promise.all(
          ids.slice(0, MAX_COMPARE_PRODUCTS).map(async (id) => {
            if (typeof id !== 'string') return null;
            try {
              const res = await productService.getByIdOrSlug(id);
              return res.product;
            } catch {
              return null;
            }
          })
        );
        if (active) {
          setCompareList(loaded.filter((item): item is Product => item !== null));
        }
      } catch {
        // Ignore malformed storage
      } finally {
        if (active) setLoadingCompare(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const toggleCompare = useCallback(
    (product: Product) => {
      // Compute the outcome from the current list instead of inside the state
      // updater, because React may defer the updater until after this function
      // returns and callers rely on the immediate result for user feedback.
      if (compareList.some((item) => item._id === product._id)) {
        const next = compareList.filter((item) => item._id !== product._id);
        setCompareList(next);
        persistIds(next);
        return { added: false, limitReached: false };
      }
      if (compareList.length >= MAX_COMPARE_PRODUCTS) {
        return { added: false, limitReached: true };
      }
      const next = [...compareList, product];
      setCompareList(next);
      persistIds(next);
      return { added: true, limitReached: false };
    },
    [compareList, persistIds]
  );

  const removeFromCompare = useCallback(
    (productId: string) => {
      setCompareList((prev) => {
        const next = prev.filter((item) => item._id !== productId);
        persistIds(next);
        return next;
      });
    },
    [persistIds]
  );

  const clearCompare = useCallback(() => {
    setCompareList([]);
    void SecureStore.deleteItemAsync(STORAGE_KEYS.COMPARE_IDS).catch(() => undefined);
  }, []);

  const isInCompare = useCallback(
    (productId: string) => compareList.some((item) => item._id === productId),
    [compareList]
  );

  return (
    <CompareContext.Provider
      value={{
        compareList,
        loadingCompare,
        toggleCompare,
        removeFromCompare,
        clearCompare,
        isInCompare,
      }}
    >
      {children}
    </CompareContext.Provider>
  );
}

export function useCompare(): CompareContextValue {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error('useCompare must be used within CompareProvider');
  return ctx;
}
