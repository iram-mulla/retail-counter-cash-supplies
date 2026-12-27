import jwt from 'jsonwebtoken';
import { Response } from 'express';
import { ENV } from '../config/env';

export interface TokenPayload {
  userId: string;
  role: 'customer' | 'admin';
  email: string;
  tokenVersion?: number;
}

const EXPIRES_IN_UNIT_MS: Record<string, number> = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
};

// Reject known placeholder/example values that are long enough to pass a length-only check.
const PLACEHOLDER_SECRET_PATTERN =
  /\breplace\b|change[_-]?me|placeholder|example|your[_-]?secret|dummy|<[^>]*>/i;

// Guards token operations even when the Express app is imported directly
// instead of started through startServer().
export function assertSigningSecret(): string {
  if (ENV.JWT_SECRET.length < 32 || PLACEHOLDER_SECRET_PATTERN.test(ENV.JWT_SECRET)) {
    throw new Error(
      'JWT_SECRET must be a unique random secret of at least 32 characters (no placeholders) before signing or verifying tokens.'
    );
  }
  return ENV.JWT_SECRET;
}

function getTokenMaxAgeMs(): number {
  const match = /^(\d+)([smhd])$/.exec(ENV.JWT_EXPIRES_IN);
  if (!match) return 7 * EXPIRES_IN_UNIT_MS.d;
  return Number(match[1]) * EXPIRES_IN_UNIT_MS[match[2]];
}

export const signToken = (payload: TokenPayload): string => {
  return jwt.sign(payload, assertSigningSecret(), {
    algorithm: 'HS256',
    expiresIn: ENV.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
};

export const verifyToken = (token: string): TokenPayload => {
  return jwt.verify(token, assertSigningSecret(), { algorithms: ['HS256'] }) as TokenPayload;
};

export const setAuthCookie = (res: Response, token: string): void => {
  const isProduction = ENV.NODE_ENV === 'production';
  res.cookie('token', token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'strict' : 'lax',
    maxAge: getTokenMaxAgeMs(),
    path: '/',
  });
};

export const clearAuthCookie = (res: Response): void => {
  const isProduction = ENV.NODE_ENV === 'production';
  res.clearCookie('token', {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'strict' : 'lax',
    path: '/',
  });
};

export const extractBearerToken = (authorization?: string): string | undefined => {
  if (!authorization?.startsWith('Bearer ')) return undefined;
  const token = authorization.slice('Bearer '.length).trim();
  return token || undefined;
};
