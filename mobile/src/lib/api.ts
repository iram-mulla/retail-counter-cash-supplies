import * as SecureStore from 'expo-secure-store';

const configuredApiBase = process.env.EXPO_PUBLIC_API_URL?.trim();
const API_BASE = (
  configuredApiBase || (__DEV__ ? 'http://10.0.2.2:5000/api' : '')
).replace(/\/+$/, '');

export async function api<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  if (!API_BASE) {
    throw new Error('Set EXPO_PUBLIC_API_URL to the deployed API base URL before using the mobile app.');
  }

  const token = await SecureStore.getItemAsync('auth_token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_BASE}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`, {
    ...options,
    headers,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || `Request failed (${response.status})`);
  return data as T;
}

export const formatINR = (value: number | null) =>
  value == null
    ? 'Price on request'
    : new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);
