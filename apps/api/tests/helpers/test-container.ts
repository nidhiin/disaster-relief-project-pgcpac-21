import { pino } from 'pino';
import type { Container } from '../../src/container';
import { createAuthService } from '../../src/modules/auth/auth.service';
import { createTokenService } from '../../src/modules/auth/token.service';
import { createExampleService } from '../../src/modules/examples/examples.service';
import { createHealthService } from '../../src/modules/health/health.service';
import { createUserService } from '../../src/modules/users/users.service';
import { createPasswordHasher } from '../../src/utils/password';
import { createTestConfig } from './config';
import {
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
    healthService: createHealthService({ checkDatabase: async () => options.databaseUp ?? true }),
    exampleService: createExampleService(),
    sessions: sessions.repo,
  };
  return { container, users, sessions, passwords, tokens };
}
