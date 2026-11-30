import { apiRequest } from '../api/client';
import { User } from '../../types';

export interface AuthResponse {
  success: boolean;
  message?: string;
  token: string;
  user: User;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  companyName: string;
  phone: string;
  country: string;
  state: string;
  city: string;
  postalCode: string;
  businessAddress: string;
  gstin?: string;
}

export interface UpdateProfilePayload {
  name?: string;
  companyName?: string;
  phone?: string;
  country?: string;
  state?: string;
  city?: string;
  postalCode?: string;
  businessAddress?: string;
  gstin?: string;
}

export const authService = {
  login(email: string, password: string) {
    return apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      skipAuth: true,
      suppressUnauthorizedCallback: true,
      body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
    });
  },

  register(payload: RegisterPayload) {
    return apiRequest<AuthResponse>('/auth/register', {
      method: 'POST',
      skipAuth: true,
      suppressUnauthorizedCallback: true,
      body: JSON.stringify({
        ...payload,
        email: payload.email.trim().toLowerCase(),
        gstin: payload.gstin?.trim() || undefined,
      }),
    });
  },

  getMe() {
    return apiRequest<{ success: boolean; user: User }>('/auth/me', {
      method: 'GET',
      suppressUnauthorizedCallback: true,
    });
  },

  updateMe(payload: UpdateProfilePayload) {
    return apiRequest<{ success: boolean; message?: string; user: User }>('/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  logout() {
    return apiRequest<{ success: boolean; message?: string }>('/auth/logout', {
      method: 'POST',
      suppressUnauthorizedCallback: true,
    });
  },
};
