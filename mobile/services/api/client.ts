import * as SecureStore from 'expo-secure-store';
import { APP_ENV } from '../../config/env';
import { STORAGE_KEYS } from '../../constants/market';
import { ApiFieldError } from '../../types';

export type ApiErrorKind = 'network' | 'timeout' | 'auth' | 'validation' | 'server' | 'config';

export class ApiError extends Error {
  status?: number;
  kind: ApiErrorKind;
  fieldErrors?: ApiFieldError[];

  constructor(
    message: string,
    options: { status?: number; kind: ApiErrorKind; fieldErrors?: ApiFieldError[] }
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = options.status;
    this.kind = options.kind;
    this.fieldErrors = options.fieldErrors;
  }
}

type UnauthorizedHandler = () => void | Promise<void>;
let unauthorizedHandler: UnauthorizedHandler | null = null;

export function registerUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

async function getStoredToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(STORAGE_KEYS.AUTH_TOKEN);
  } catch {
    return null;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableStatus(status?: number): boolean {
  return status === 502 || status === 503 || status === 504 || status === 408;
}

export interface RequestOptions extends RequestInit {
  timeoutMs?: number;
  retries?: number;
  skipAuth?: boolean;
  suppressUnauthorizedCallback?: boolean;
}

export async function apiRequest<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  if (!APP_ENV.isApiConfigured || !APP_ENV.apiBaseUrl) {
    throw new ApiError(APP_ENV.apiConfigError || 'API base URL is not configured.', {
      kind: 'config',
    });
  }

  const method = (options.method || 'GET').toUpperCase();
  const isIdempotentGet = method === 'GET';
  // Never automatically retry POST/PATCH/PUT/DELETE mutations to prevent duplicate enquiries.
  const maxRetries = isIdempotentGet ? (options.retries ?? 2) : 0;
  const timeoutMs = options.timeoutMs ?? APP_ENV.requestTimeoutMs;
  const url = `${APP_ENV.apiBaseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  let attempt = 0;

  while (true) {
    const controller = new AbortController();
    const externalSignal = options.signal;

    const onExternalAbort = () => controller.abort();
    if (externalSignal) {
      if (externalSignal.aborted) {
        throw new ApiError('Request cancelled.', { kind: 'network' });
      }
      externalSignal.addEventListener('abort', onExternalAbort);
    }

    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const token = options.skipAuth ? null : await getStoredToken();
      const isMultipartBody =
        typeof FormData !== 'undefined' && options.body instanceof FormData;
      const headers: Record<string, string> = {
        Accept: 'application/json',
        ...(isMultipartBody ? {} : { 'Content-Type': 'application/json' }),
        ...(options.headers as Record<string, string> | undefined),
      };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const response = await fetch(url, {
        ...options,
        method,
        headers,
        signal: controller.signal,
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        const message = payload?.message || `Server error (${response.status}).`;

        if (response.status === 401) {
          if (!options.suppressUnauthorizedCallback && unauthorizedHandler) {
            await unauthorizedHandler();
          }
          throw new ApiError(message, { status: 401, kind: 'auth' });
        }

        if (response.status === 400) {
          throw new ApiError(message, {
            status: 400,
            kind: 'validation',
            fieldErrors: Array.isArray(payload?.errors) ? payload.errors : undefined,
          });
        }

        if (isIdempotentGet && isRetryableStatus(response.status) && attempt < maxRetries) {
          attempt += 1;
          await sleep(400 * Math.pow(2, attempt - 1));
          continue;
        }

        throw new ApiError(message, {
          status: response.status,
          kind: 'server',
        });
      }

      return payload as T;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }

      const isAbort = error instanceof Error && error.name === 'AbortError';
      if (externalSignal?.aborted) {
        throw new ApiError('Request cancelled.', { kind: 'network' });
      }

      if (isIdempotentGet && attempt < maxRetries) {
        attempt += 1;
        await sleep(400 * Math.pow(2, attempt - 1));
        continue;
      }

      if (isAbort) {
        throw new ApiError(
          'The server took too long to respond. If the backend was sleeping, please try again in a moment.',
          { kind: 'timeout' }
        );
      }

      throw new ApiError(
        'Unable to reach the server. Please check your internet connection and try again.',
        { kind: 'network' }
      );
    } finally {
      clearTimeout(timer);
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }
    }

  }
}

export function resolveApiAssetUrl(assetUrl: string): string {
  if (assetUrl.startsWith('/uploads/products/')) {
    if (!APP_ENV.apiBaseUrl) {
      throw new ApiError('API base URL is required to load uploaded product images.', {
        kind: 'config',
      });
    }
    return new URL(assetUrl, new URL(APP_ENV.apiBaseUrl).origin).toString();
  }
  try {
    const url = new URL(assetUrl);
    return ['http:', 'https:'].includes(url.protocol) ? assetUrl : '';
  } catch {
    return '';
  }
}
