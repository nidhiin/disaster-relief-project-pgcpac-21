import { Router } from 'express';
import type { Container } from '../container';
import { createAuthRouter } from '../modules/auth/auth.routes';
import { createExampleRouter } from '../modules/examples/examples.routes';
import { createHealthRouter } from '../modules/health/health.routes';
import { createUserRouter } from '../modules/users/users.routes';

/** Mounts every feature module under /api/v1 (see app.ts). */
export function createApiRouter(container: Container): Router {
  const router = Router();
  const { config, tokens } = container;

  router.use('/', createHealthRouter(container));
  router.use('/auth', createAuthRouter({ authService: container.authService, config }));
  router.use('/users', createUserRouter({ userService: container.userService, tokens }));
  router.use(
    '/examples',
    createExampleRouter({ exampleService: container.exampleService, tokens }),
  ); // demo

  return router;
}
