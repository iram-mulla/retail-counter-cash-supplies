import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import {
  ADMIN_SESSION_COOKIE,
  getConfiguredApiBase,
  resolveAdminRequest,
  sanitizeNextPath,
} from './lib/adminSession';

export async function middleware(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);
  const pathname = request.nextUrl.pathname;
  requestHeaders.set('x-pathname', pathname);

  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    const sessionToken = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
    const decision = await resolveAdminRequest(sessionToken, getConfiguredApiBase(), fetch);
    if (!decision.allowed) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('next', sanitizeNextPath(pathname + request.nextUrl.search));
      const response = NextResponse.redirect(loginUrl);
      response.cookies.delete(ADMIN_SESSION_COOKIE);
      return response;
    }
  }

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
