import { Router, type Request, type Response } from 'express';
import type { ParamsDictionary } from 'express-serve-static-core';
import {
  loginSchema,
  registerSchema,
  type AuthResponseDto,
  type LoginInput,
  type RegisterInput,
} from '@repo/shared';
import {
  clearRefreshCookieOptions,
  REFRESH_COOKIE_NAME,
  refreshCookieOptions,
} from '../../config/cookies';
import type { AppConfig } from '../../config/env';
import { createAuthRateLimiters, csrfProtection, validate } from '../../middlewares';
import { sendNoContent, sendSuccess } from '../../utils/api-response';
import type { AuthResult, AuthService } from './auth.service';
import type { SessionContext } from './session.repository';

function sessionContext(req: Request): SessionContext {
  return { userAgent: req.get('user-agent'), ipAddress: req.ip };
}

function readRefreshCookie(req: Request): string | undefined {
  const cookies = req.cookies as Record<string, unknown> | undefined;
  const value = cookies?.[REFRESH_COOKIE_NAME];
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

export function createAuthRouter(deps: { authService: AuthService; config: AppConfig }): Router {
  const { authService, config } = deps;
  const router = Router();
  const { authLimiter, loginLimiter } = createAuthRateLimiters(config);
  const csrf = csrfProtection(config.corsOrigins);

  /** Puts the refresh token in an HttpOnly cookie and returns the rest as JSON. */
  function respondWithSession(res: Response, result: AuthResult, status = 200) {
    const { refreshToken, ...body } = result;
    res.cookie(REFRESH_COOKIE_NAME, refreshToken, refreshCookieOptions(config));
    // Tokens must never be cached by browsers or proxies.
    res.setHeader('Cache-Control', 'no-store');
    sendSuccess<AuthResponseDto>(res, body, status);
  }

  function clearSession(res: Response) {
    res.clearCookie(REFRESH_COOKIE_NAME, clearRefreshCookieOptions(config));
  }

  router.post(
    '/register',
    authLimiter,
    validate({ body: registerSchema }),
    async (req: Request<ParamsDictionary, unknown, RegisterInput>, res: Response) => {
      respondWithSession(res, await authService.register(req.body, sessionContext(req)), 201);
    },
  );
  router.post(
    '/login',
    authLimiter,
    loginLimiter,
    validate({ body: loginSchema }),
    async (req: Request<ParamsDictionary, unknown, LoginInput>, res: Response) => {
      respondWithSession(res, await authService.login(req.body, sessionContext(req)));
    },
  );
  // Cookie-authenticated endpoints → CSRF protection.
  router.post('/refresh', csrf, async (req, res) => {
    try {
      respondWithSession(
        res,
        await authService.refresh(readRefreshCookie(req), sessionContext(req)),
      );
    } catch (error) {
      clearSession(res); // an invalid cookie is useless; remove it
      throw error;
    }
  });
  router.post('/logout', csrf, async (req, res) => {
    await authService.logout(readRefreshCookie(req));
    clearSession(res);
    sendNoContent(res);
  });

  return router;
}
