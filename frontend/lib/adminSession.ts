export const ADMIN_SESSION_COOKIE = 'rcchs_admin_session';
export const ADMIN_SESSION_MAX_AGE_SECONDS = 60 * 60; // 1 hour cookie TTL; backend JWT expiry still governs

export type AdminSessionResult =
  | { allowed: true }
  | { allowed: false; reason: 'missing_session' | 'invalid_session' };

export function getConfiguredApiBase(): string {
  return (process.env.NEXT_PUBLIC_API_URL || '').trim().replace(/\/+$/, '');
}

/**
 * Server-side check against the authoritative backend. The frontend never
 * decodes or trusts a client-side role flag; /api/auth/me enforces the JWT
 * signature, expiry and current tokenVersion.
 */
export async function verifyAdminSessionToken(
  token: string | undefined,
  apiBase: string,
  fetchImpl: typeof fetch = fetch
): Promise<boolean> {
  if (!token || !apiBase || !/^https?:\/\//i.test(apiBase)) return false;
  try {
    const response = await fetchImpl(`${apiBase}/auth/me`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (!response.ok) return false;
    const data = (await response.json()) as { success?: boolean; user?: { role?: string } };
    return data.success === true && data.user?.role === 'admin';
  } catch {
    // Fail closed on network or backend errors.
    return false;
  }
}

export async function resolveAdminRequest(
  cookieToken: string | undefined,
  apiBase: string,
  fetchImpl: typeof fetch = fetch
): Promise<AdminSessionResult> {
  if (!cookieToken) return { allowed: false, reason: 'missing_session' };
  const allowed = await verifyAdminSessionToken(cookieToken, apiBase, fetchImpl);
  return allowed ? { allowed: true } : { allowed: false, reason: 'invalid_session' };
}

/** Prevent open redirects when carrying the requested admin path through /login. */
export function sanitizeNextPath(pathname: string): string {
  if (!pathname.startsWith('/') || pathname.startsWith('//') || pathname.includes('\\')) return '/';
  return pathname;
}
