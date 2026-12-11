import type { Request, Response } from 'express';
import { sendSuccess } from '../../utils/api-response';
import type { HealthService } from './health.service';

export function createHealthController(healthService: HealthService) {
  return {
    /** Liveness: the process is running. Never touches dependencies. */
    health(_req: Request, res: Response) {
      sendSuccess(res, healthService.liveness());
    },
    /** Readiness: dependencies are reachable, so the instance may receive traffic. */
    async ready(_req: Request, res: Response) {
      const result = await healthService.readiness();
      sendSuccess(res, result, result.status === 'ready' ? 200 : 503);
    },
  };
}
