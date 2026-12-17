import Constants from 'expo-constants';

const PRIVATE_OR_LOCAL_HOST_PATTERN =
  /^https?:\/\/(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?(\/|$)/i;

const rawApiUrl = (process.env.EXPO_PUBLIC_API_URL || '').trim().replace(/\/+$/, '');

export function validateProductionApiUrl(url: string, isDev: boolean): {
  valid: boolean;
  url: string;
  reason?: string;
} {
  if (!url) {
    return {
      valid: false,
      url: '',
      reason:
        'EXPO_PUBLIC_API_URL is not configured. Set it to your public HTTPS Render backend URL ending in /api.',
    };
  }

  if (url.includes('<') || url.includes('>')) {
    return {
      valid: false,
      url: '',
      reason:
        'EXPO_PUBLIC_API_URL still contains a placeholder. Replace it with your actual Render backend URL ending in /api.',
    };
  }

  if (!isDev) {
    if (!url.startsWith('https://')) {
      return {
        valid: false,
        url: '',
        reason: 'Production API URL must use HTTPS.',
      };
    }
    if (PRIVATE_OR_LOCAL_HOST_PATTERN.test(url)) {
      return {
        valid: false,
        url: '',
        reason: 'Production API URL must not point to localhost or a private LAN IP address.',
      };
    }
  }

  return { valid: true, url };
}

const validation = validateProductionApiUrl(rawApiUrl, typeof __DEV__ !== 'undefined' ? __DEV__ : false);

export const APP_ENV = {
  apiBaseUrl: validation.url,
  isApiConfigured: validation.valid,
  apiConfigError: validation.reason || '',
  appName: Constants.expoConfig?.name || 'Retail Cash Supplies',
  appVersion: Constants.expoConfig?.version || '1.0.0',
  requestTimeoutMs: 30000,
  healthTimeoutMs: 15000,
} as const;
