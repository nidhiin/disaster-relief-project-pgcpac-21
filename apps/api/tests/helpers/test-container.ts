import { pino } from 'pino';
import type { Container } from '../../src/container';
import { createExampleService } from '../../src/modules/examples/examples.service';
import { createHealthService } from '../../src/modules/health/health.service';
import { createTestConfig } from './config';

export function createTestContainer(options: { databaseUp?: boolean } = {}) {
  const container: Container = {
    config: createTestConfig(),
    logger: pino({ level: 'silent' }),
    healthService: createHealthService({ checkDatabase: async () => options.databaseUp ?? true }),
    exampleService: createExampleService(),
  };
  return { container };
}
