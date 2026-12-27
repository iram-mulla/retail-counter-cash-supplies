import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_MAX_AGE_SECONDS,
  getConfiguredApiBase,
  verifyAdminSessionToken,
} from '../../../../lib/adminSession';

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge,
  };
}

/**
 * Sets or clears a same-origin httpOnly admin-session cookie after the backend
 * confirms that the supplied Bearer JWT belongs to an active admin account.
 * The cookie value is the verified JWT so middleware can re-check tokenVersion
 * live with /api/auth/me on every /admin/* navigation.
 */
export async function POST(request: NextRequest) {
  let token: string | undefined;
  try {
    const body = (await request.json()) as { token?: unknown };
    if (typeof body.token === 'string' && body.token.trim()) {
      token = body.token.trim();
    }
  } catch {
    token = undefined;
  }

  const isAdmin = await verifyAdminSessionToken(token, getConfiguredApiBase(), fetch);
  const response = NextResponse.json({ admin: isAdmin });
  if (isAdmin && token) {
    response.cookies.set(ADMIN_SESSION_COOKIE, token, cookieOptions(ADMIN_SESSION_MAX_AGE_SECONDS));
  } else {
    response.cookies.set(ADMIN_SESSION_COOKIE, '', cookieOptions(0));
  }
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ admin: false });
  response.cookies.set(ADMIN_SESSION_COOKIE, '', cookieOptions(0));
  return response;
}
