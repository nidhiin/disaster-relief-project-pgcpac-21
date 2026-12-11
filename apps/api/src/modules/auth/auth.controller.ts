import type { ParamsDictionary } from 'express-serve-static-core';
import type { Request, Response } from 'express';
import type { AuthResponseDto } from '@repo/shared';
import {
  clearRefreshCookieOptions,
  REFRESH_COOKIE_NAME,
  refreshCookieOptions,
} from '../../config/cookies';
import type { AppConfig } from '../../config/env';
import { sendNoContent, sendSuccess } from '../../utils/api-response';
import type { AuthService } from './auth.service';
import type { AuthResult, SessionContext } from './auth.types';
import type { LoginInput, RegisterInput } from './auth.validators';

function sessionContext(req: Request): SessionContext {
  return { userAgent: req.get('user-agent'), ipAddress: req.ip };
}

function readRefreshCookie(req: Request): string | undefined {
  const cookies = req.cookies as Record<string, unknown> | undefined;
  const value = cookies?.[REFRESH_COOKIE_NAME];
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

export function createAuthController(authService: AuthService, config: AppConfig) {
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

  return {
    async register(req: Request<ParamsDictionary, unknown, RegisterInput>, res: Response) {
      respondWithSession(res, await authService.register(req.body, sessionContext(req)), 201);
    },

    async login(req: Request<ParamsDictionary, unknown, LoginInput>, res: Response) {
      respondWithSession(res, await authService.login(req.body, sessionContext(req)));
    },

    async refresh(req: Request, res: Response) {
      try {
        respondWithSession(
          res,
          await authService.refresh(readRefreshCookie(req), sessionContext(req)),
        );
      } catch (error) {
        clearSession(res); // an invalid cookie is useless; remove it
        throw error;
      }
    },

    async logout(req: Request, res: Response) {
      await authService.logout(readRefreshCookie(req));
      clearSession(res);
      sendNoContent(res);
    },
  };
}
