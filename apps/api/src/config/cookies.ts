import type { CookieOptions } from 'express';
import { API_PREFIX } from '@repo/shared';
import type { AppConfig } from './env';

/** Name of the HttpOnly cookie that carries the refresh token. */
export const REFRESH_COOKIE_NAME = 'refresh_token';

/** The cookie is only sent to the auth endpoints, never to other API routes. */
export const REFRESH_COOKIE_PATH = `${API_PREFIX}/auth`;

export function refreshCookieOptions(config: AppConfig): CookieOptions {
  return {
    httpOnly: true,
    secure: config.cookies.secure,
    sameSite: config.cookies.sameSite,
    domain: config.cookies.domain,
    path: REFRESH_COOKIE_PATH,
    maxAge: config.jwt.refreshTtl * 1000,
  };
}

export function clearRefreshCookieOptions(config: AppConfig): CookieOptions {
  const { maxAge: _maxAge, ...rest } = refreshCookieOptions(config);
  return rest;
}
