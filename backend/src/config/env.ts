import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const NODE_ENV = process.env.NODE_ENV || 'development';
const appEnvironments = ['development', 'test', 'staging', 'production'] as const;
const emailProviders = ['mock', 'resend', 'brevo', 'disabled'] as const;
const imageStorageProviders = ['local', 'cloudinary', 'disabled'] as const;

function parseAppEnvironment(value: string | undefined): (typeof appEnvironments)[number] {
  const defaultEnvironment = NODE_ENV === 'production' ? 'production' : NODE_ENV === 'test' ? 'test' : 'development';
  const environment = value || defaultEnvironment;
  const parsed = appEnvironments.find((candidate) => candidate === environment);
  if (!parsed) {
    throw new Error(`APP_ENVIRONMENT must be one of: ${appEnvironments.join(', ')}.`);
  }
  return parsed;
}

function parseProvider<T extends readonly string[]>(
  value: string | undefined,
  allowed: T,
  fallback: T[number],
  settingName: string
): T[number] {
  if (!value) return fallback;
  const provider = allowed.find((candidate) => candidate === value);
  if (!provider) {
    throw new Error(`${settingName} must be one of: ${allowed.join(', ')}.`);
  }
  return provider;
}

// Explicit, bounded proxy-hop count only (never "true"/unbounded trust).
// Unset or 0 keeps Express req.ip as the direct peer address.
export function parseTrustProxyHops(value: string | undefined): number {
  if (!value || value.trim() === '') return 0;
  if (!/^[0-2]$/.test(value.trim())) {
    throw new Error('TRUST_PROXY_HOPS must be one of: 0, 1, 2 (0 disables proxy trust).');
  }
  return Number(value.trim());
}

const JWT_EXPIRES_IN_UNIT_SECONDS: Record<string, number> = {
  s: 1,
  m: 60,
  h: 60 * 60,
  d: 24 * 60 * 60,
};
const MAX_JWT_EXPIRES_IN_SECONDS = 30 * 24 * 60 * 60;

export function parseJwtExpiresIn(value: string | undefined): string {
  const expiresIn = value || '7d';
  const match = /^([1-9]\d*)([smhd])$/.exec(expiresIn);
  if (!match || Number(match[1]) * JWT_EXPIRES_IN_UNIT_SECONDS[match[2]] > MAX_JWT_EXPIRES_IN_SECONDS) {
    throw new Error('JWT_EXPIRES_IN must be a positive duration up to 30d, such as 7d, 12h, or 30m.');
  }
  return expiresIn;
}

export const ENV = {
  PORT: process.env.PORT || '5000',
  NODE_ENV,
  APP_ENVIRONMENT: parseAppEnvironment(process.env.APP_ENVIRONMENT),
  MONGODB_URI:
    process.env.MONGODB_URI ||
    (NODE_ENV === 'production' ? '' : 'mongodb://127.0.0.1:27017/retail_cash_supplies'),
  JWT_SECRET: process.env.JWT_SECRET || '',
  JWT_EXPIRES_IN: parseJwtExpiresIn(process.env.JWT_EXPIRES_IN),
  TRUST_PROXY_HOPS: parseTrustProxyHops(process.env.TRUST_PROXY_HOPS),
  CLIENT_URL: process.env.CLIENT_URL || (NODE_ENV === 'production' ? '' : 'http://localhost:3000'),
  ADMIN_SETUP_SECRET: process.env.ADMIN_SETUP_SECRET || '',
  EMAIL_PROVIDER: parseProvider(
    process.env.EMAIL_PROVIDER,
    emailProviders,
    NODE_ENV === 'development' || NODE_ENV === 'test' ? 'mock' : 'disabled',
    'EMAIL_PROVIDER'
  ),
  EMAIL_FROM: process.env.EMAIL_FROM || '',
  RESEND_API_KEY: process.env.RESEND_API_KEY || '',
  BREVO_API_KEY: process.env.BREVO_API_KEY || '',
  PRODUCT_IMAGE_PROVIDER: parseProvider(
    process.env.PRODUCT_IMAGE_PROVIDER,
    imageStorageProviders,
    NODE_ENV === 'development' || NODE_ENV === 'test' ? 'local' : 'disabled',
    'PRODUCT_IMAGE_PROVIDER'
  ),
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME || '',
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY || '',
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET || '',
  CLOUDINARY_FOLDER: process.env.CLOUDINARY_FOLDER || 'retail-cash-supplies/products',
};
