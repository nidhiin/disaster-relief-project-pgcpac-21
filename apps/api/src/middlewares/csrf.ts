import type { RequestHandler } from 'express';
import { CSRF_HEADER, CSRF_HEADER_VALUE, ERROR_CODES } from '@repo/shared';
import { ForbiddenError } from '../errors';

/**
 * CSRF protection for endpoints that authenticate with the refresh-token
 * COOKIE (/auth/refresh, /auth/logout). Defence in depth:
 *
 * 1. The cookie is SameSite (lax/strict) and scoped to /api/v1/auth.
 * 2. A custom header is required. Cross-site HTML forms cannot set headers,
 *    and cross-origin fetch() with custom headers triggers a CORS preflight
 *    that only allowed origins pass.
 * 3. If the browser sends an Origin header it must be an allowed origin.
 */
export function csrfProtection(allowedOrigins: string[]): RequestHandler {
  return (req, _res, next) => {
    if (req.get(CSRF_HEADER) !== CSRF_HEADER_VALUE) {
      next(new ForbiddenError('Missing CSRF header', ERROR_CODES.CSRF_FAILED));
      return;
    }
    const origin = req.get('origin');
    if (origin && !allowedOrigins.includes(origin)) {
      next(new ForbiddenError('Origin not allowed', ERROR_CODES.CSRF_FAILED));
      return;
    }
    next();
  };
}
