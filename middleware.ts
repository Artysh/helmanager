import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

// Paths that require authentication
const protectedPaths = ['/dashboard', '/api/repos', '/api/files', '/api/admin'];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Note: Rate limiting moved to API routes due to Edge runtime limitations
  // See individual API routes for rate limiting implementation

  // Check authentication for protected routes
  if (protectedPaths.some((path) => pathname.startsWith(path))) {
    const token = await getToken({
      req: request,
      secret: process.env.NEXTAUTH_SECRET,
    });

    if (!token) {
      const url = new URL('/auth/signin', request.url);
      url.searchParams.set('callbackUrl', pathname);
      return NextResponse.redirect(url);
    }
  }

  // Add security headers
  const response = NextResponse.next();

  // CSRF Protection: Check for custom header on state-changing requests
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method)) {
    if (pathname.startsWith('/api')) {
      const csrfHeader = request.headers.get('x-csrf-token');
      const origin = request.headers.get('origin');
      const host = request.headers.get('host');

      // Allow same-origin requests or requests with CSRF token
      if (origin && !origin.includes(host || '')) {
        // For cross-origin requests, require CSRF token
        if (!csrfHeader) {
          return NextResponse.json({ error: 'CSRF token required' }, { status: 403 });
        }
      }
    }
  }

  // Add security headers to response
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files (public folder)
     */
    '/((?!_next/static|_next/image|favicon.ico|public).*)',
  ],
};

