import { Router } from 'express';
import { createHealthController } from './health.controller';
import type { HealthService } from './health.service';

export function createHealthRouter(deps: { healthService: HealthService }): Router {
  const router = Router();
  const controller = createHealthController(deps.healthService);
  router.get('/health', controller.health);
  router.get('/ready', controller.ready);
  return router;
}
