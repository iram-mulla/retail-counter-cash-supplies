const configuredApiBase = process.env.NEXT_PUBLIC_API_URL;
const API_BASE = (
  configuredApiBase ||
  (process.env.NODE_ENV === 'development' ? 'http://localhost:5000/api' : '')
).replace(/\/+$/, '');

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  errors?: Array<{ field: string; message: string }>;
  [key: string]: any;
}

export async function fetchApi<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  if (!API_BASE) {
    throw new Error('NEXT_PUBLIC_API_URL must be configured for production API requests.');
  }

  const url = `${API_BASE}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  // Read client-side token from localStorage if available
  let token = '';
  if (typeof window !== 'undefined') {
    token = localStorage.getItem('token') || '';
  }

  const defaultHeaders: Record<string, string> = {
    ...(typeof FormData !== 'undefined' && options.body instanceof FormData
      ? {}
      : { 'Content-Type': 'application/json' }),
  };

  if (token) {
    defaultHeaders['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    ...options,
    credentials: 'include', // Automatically send and receive HTTP-only cookies
    headers: {
      ...defaultHeaders,
      ...(options.headers as Record<string, string>),
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorMsg = data.message || `Request failed with status ${response.status}`;
    const err = new Error(errorMsg) as any;
    err.status = response.status;
    err.errors = data.errors;
    throw err;
  }

  return data as T;
}

export function resolveApiAssetUrl(assetUrl: string, apiBase = API_BASE): string {
  if (assetUrl.startsWith('/uploads/products/')) {
    if (!apiBase) {
      throw new Error('NEXT_PUBLIC_API_URL is required to load locally uploaded product images.');
    }
    return new URL(assetUrl, new URL(apiBase).origin).toString();
  }
  try {
    const url = new URL(assetUrl);
    return ['http:', 'https:'].includes(url.protocol) ? assetUrl : '';
  } catch {
    return '';
  }
}
