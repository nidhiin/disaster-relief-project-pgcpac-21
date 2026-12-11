import { Router } from 'express';
import type { Container } from '../container';
import { createExampleRouter } from '../modules/examples/examples.routes';
import { createHealthRouter } from '../modules/health/health.routes';

/** Mounts every feature module under /api/v1 (see app.ts). */
export function createApiRouter(container: Container): Router {
  const router = Router();

  router.use('/', createHealthRouter(container));
  router.use('/examples', createExampleRouter({ exampleService: container.exampleService })); // demo

  return router;
}
