import { apiRequest } from '../api/client';
import { Enquiry, PaginatedEnquiriesResponse } from '../../types';

export interface CreateEnquiryPayload {
  customerName: string;
  businessName: string;
  email: string;
  phone: string;
  country: string;
  state: string;
  city: string;
  postalCode: string;
  businessAddress: string;
  gstin?: string;
  productId?: string;
  productName?: string;
  requiredQuantity: number;
  message: string;
}

export interface CreateEnquiryResponse {
  success: boolean;
  message: string;
  enquiry: Enquiry;
}

export const enquiryService = {
  create(payload: CreateEnquiryPayload) {
    return apiRequest<CreateEnquiryResponse>('/enquiries', {
      method: 'POST',
      body: JSON.stringify({
        ...payload,
        email: payload.email.trim().toLowerCase(),
        gstin: payload.gstin?.trim() || undefined,
      }),
    });
  },

  listMine(page = 1, limit = 20, signal?: AbortSignal) {
    return apiRequest<PaginatedEnquiriesResponse>(`/enquiries/my?page=${page}&limit=${limit}`, {
      method: 'GET',
      signal,
    });
  },

  getMineById(id: string, signal?: AbortSignal) {
    return apiRequest<{ success: boolean; enquiry: Enquiry }>(
      `/enquiries/my/${encodeURIComponent(id)}`,
      {
        method: 'GET',
        signal,
      }
    );
  },
};
