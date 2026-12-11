import type { RequestHandler } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { ERROR_CODES, type ApiError } from '@repo/shared';
import type { AppConfig } from '../config/env';

function limitExceeded(message: string): ApiError {
  return { success: false, error: { code: ERROR_CODES.RATE_LIMITED, message } };
}

/**
 * Brute-force protection (in-memory store: fine for a single instance; use a
 * shared store if you run several API instances).
 */
export function createAuthRateLimiters(config: AppConfig): {
  authLimiter: RequestHandler;
  loginLimiter: RequestHandler;
} {
  // All auth attempts per IP.
  const authLimiter = rateLimit({
    windowMs: config.rateLimit.authWindowMs,
    limit: config.rateLimit.authMax,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: limitExceeded('Too many requests, please try again later'),
  });

  // FAILED logins per IP + email: slows down password guessing on one account.
  const loginLimiter = rateLimit({
    windowMs: config.rateLimit.authWindowMs,
    limit: Math.max(5, Math.floor(config.rateLimit.authMax / 2)),
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => {
      const body: unknown = req.body;
      const email =
        typeof body === 'object' &&
        body !== null &&
        'email' in body &&
        typeof body.email === 'string'
          ? body.email.trim().toLowerCase()
          : '';
      return `${ipKeyGenerator(req.ip ?? '')}:${email}`;
    },
    message: limitExceeded('Too many failed login attempts, please try again later'),
  });

  return { authLimiter, loginLimiter };
}
