import type { AppConfig } from './config/env';
import type { Logger } from './config/logger';
import { createExampleService } from './modules/examples/examples.service';
import { createHealthService } from './modules/health/health.service';

export interface AppDependencies {
  config: AppConfig;
  logger: Logger;
}

/**
 * Composition root: the ONE place where services are wired together.
 * Tests can build their own container with fakes.
 */
export function createContainer({ config, logger }: AppDependencies) {
  return {
    config,
    logger,
    // There is no database yet, so the API is ready as soon as it is up.
    healthService: createHealthService({ checkDatabase: async () => true }),
    exampleService: createExampleService(),
  };
}

export type Container = ReturnType<typeof createContainer>;
