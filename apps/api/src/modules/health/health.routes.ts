import { Router } from 'express';
import { sendSuccess } from '../../utils/api-response';
import type { HealthService } from './health.service';

export function createHealthRouter({ healthService }: { healthService: HealthService }): Router {
  const router = Router();
  /** Liveness: the process is running. Never touches dependencies. */
  router.get('/health', (_req, res) => {
    sendSuccess(res, healthService.liveness());
  });
  /** Readiness: dependencies are reachable, so the instance may receive traffic. */
  router.get('/ready', async (_req, res) => {
    const result = await healthService.readiness();
    sendSuccess(res, result, result.status === 'ready' ? 200 : 503);
  });
  return router;
}
