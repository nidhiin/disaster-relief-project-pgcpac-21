import { Router } from 'express';
import type { AppConfig } from '../../config/env';
import { createAuthRateLimiters, csrfProtection, validate } from '../../middlewares';
import { createAuthController } from './auth.controller';
import type { AuthService } from './auth.service';
import { loginSchema, registerSchema } from './auth.validators';

export function createAuthRouter(deps: { authService: AuthService; config: AppConfig }): Router {
  const router = Router();
  const controller = createAuthController(deps.authService, deps.config);
  const { authLimiter, loginLimiter } = createAuthRateLimiters(deps.config);
  const csrf = csrfProtection(deps.config.corsOrigins);

  router.post('/register', authLimiter, validate({ body: registerSchema }), controller.register);
  router.post(
    '/login',
    authLimiter,
    loginLimiter,
    validate({ body: loginSchema }),
    controller.login,
  );
  // Cookie-authenticated endpoints → CSRF protection.
  router.post('/refresh', csrf, controller.refresh);
  router.post('/logout', csrf, controller.logout);

  return router;
}
