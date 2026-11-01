'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Product } from '../types';

interface CompareContextType {
  compareList: Product[];
  addToCompare: (product: Product) => void;
  removeFromCompare: (productId: string) => void;
  clearCompare: () => void;
  isInCompare: (productId: string) => boolean;
}

const CompareContext = createContext<CompareContextType | undefined>(undefined);

export const CompareProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [compareList, setCompareList] = useState<Product[]>([]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = sessionStorage.getItem('retail_compare_list');
      if (stored) {
        try {
          setCompareList(JSON.parse(stored));
        } catch (_) {}
      }
    }
  }, []);

  const saveToStorage = (list: Product[]) => {
    setCompareList(list);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('retail_compare_list', JSON.stringify(list));
    }
  };

  const addToCompare = (product: Product) => {
    if (compareList.some((p) => p._id === product._id)) {
      removeFromCompare(product._id);
      return;
    }
    if (compareList.length >= 4) {
      alert('You can compare up to 4 products at a time. Please remove one first.');
      return;
    }
    saveToStorage([...compareList, product]);
  };

  const removeFromCompare = (productId: string) => {
    const updated = compareList.filter((p) => p._id !== productId);
    saveToStorage(updated);
  };

  const clearCompare = () => {
    saveToStorage([]);
  };

  const isInCompare = (productId: string) => {
    return compareList.some((p) => p._id === productId);
  };

  return (
    <CompareContext.Provider
      value={{
        compareList,
        addToCompare,
        removeFromCompare,
        clearCompare,
        isInCompare,
      }}
    >
      {children}
    </CompareContext.Provider>
  );
};

export const useCompare = () => {
  const context = useContext(CompareContext);
  if (!context) {
    throw new Error('useCompare must be used within a CompareProvider');
  }
  return context;
};
