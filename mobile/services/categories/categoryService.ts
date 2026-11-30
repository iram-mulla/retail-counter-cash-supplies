import { apiRequest } from '../api/client';
import { Category } from '../../types';

export const categoryService = {
  getAll(signal?: AbortSignal) {
    return apiRequest<{ success: boolean; count: number; categories: Category[] }>('/categories', {
      method: 'GET',
      skipAuth: true,
      signal,
    });
  },

  getByIdOrSlug(idOrSlug: string, signal?: AbortSignal) {
    return apiRequest<{ success: boolean; category: Category }>(
      `/categories/${encodeURIComponent(idOrSlug)}`,
      {
        method: 'GET',
        skipAuth: true,
        signal,
      }
    );
  },
};
