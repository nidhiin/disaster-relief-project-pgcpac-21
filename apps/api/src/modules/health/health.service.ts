import type { HealthDto, ReadinessDto } from '@repo/shared';

export interface HealthService {
  liveness(): HealthDto;
  readiness(): Promise<ReadinessDto>;
}

/** `checkDatabase` is injected so the service stays free of Prisma details. */
export function createHealthService(deps: {
  checkDatabase: () => Promise<boolean>;
}): HealthService {
  return {
    liveness: () => ({
      status: 'ok',
      uptime: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    }),
    async readiness() {
      const database = (await deps.checkDatabase()) ? 'up' : 'down';
      return { status: database === 'up' ? 'ready' : 'not_ready', checks: { database } };
    },
  };
}
