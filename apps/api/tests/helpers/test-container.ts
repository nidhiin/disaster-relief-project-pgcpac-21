import { pino } from 'pino';
import type { Container } from '../../src/container';
import { createAuthService } from '../../src/modules/auth/auth.service';
import { createTokenService } from '../../src/modules/auth/token.service';
import { createExampleService } from '../../src/modules/examples/examples.service';
import { createHealthService } from '../../src/modules/health/health.service';
import { createCampService } from '../../src/modules/camps/camps.service';
import { createDisasterService } from '../../src/modules/disasters/disasters.service';
import { createUserService } from '../../src/modules/users/users.service';
import { createPasswordHasher } from '../../src/utils/password';
import { createTestConfig } from './config';
import {
  createInMemoryCampRepository,
  createInMemoryDisasterRepository,
  createInMemorySessionRepository,
  createInMemoryUserRepository,
} from './in-memory-repositories';

/**
 * Same shape as the real container, but backed by in-memory repositories so
 * HTTP-level tests run without a database.
 */
export function createTestContainer(options: { databaseUp?: boolean } = {}) {
  const config = createTestConfig();
  const tokens = createTokenService(config.jwt);
  const passwords = createPasswordHasher(config.bcryptRounds);
  const users = createInMemoryUserRepository();
  const sessions = createInMemorySessionRepository();
  const disasters = createInMemoryDisasterRepository();
  const camps = createInMemoryCampRepository(disasters.repo, users.repo);

  const container: Container = {
    config,
    logger: pino({ level: 'silent' }),
    tokens,
    passwords,
    authService: createAuthService({
      users: users.repo,
      sessions: sessions.repo,
      tokens,
      passwords,
    }),
    userService: createUserService({ users: users.repo }),
    disasterService: createDisasterService({ disasters: disasters.repo }),
    campService: createCampService({
      camps: camps.repo,
      disasters: disasters.repo,
      users: users.repo,
    }),
    healthService: createHealthService({ checkDatabase: async () => options.databaseUp ?? true }),
    exampleService: createExampleService(),
    sessions: sessions.repo,
  };
  return { container, users, sessions, disasters, camps, passwords, tokens };
}
