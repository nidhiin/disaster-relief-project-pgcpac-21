import { isDatabaseHealthy, type PrismaClient } from '@repo/database';
import type { AppConfig } from './config/env';
import type { Logger } from './config/logger';
import { createAuthService } from './modules/auth/auth.service';
import { createSessionRepository } from './modules/auth/session.repository';
import { createTokenService } from './modules/auth/token.service';
import { createExampleService } from './modules/examples/examples.service';
import { createHealthService } from './modules/health/health.service';
import { createUserRepository } from './modules/users/users.repository';
import { createUserService } from './modules/users/users.service';
import { createPasswordHasher } from './utils/password';

export interface AppDependencies {
  config: AppConfig;
  logger: Logger;
  prisma: PrismaClient;
}

/**
 * Composition root: the ONE place where repositories and services are wired
 * together. Tests can build their own container with fakes.
 */
export function createContainer({ config, logger, prisma }: AppDependencies) {
  const tokens = createTokenService(config.jwt);
  const passwords = createPasswordHasher(config.bcryptRounds);
  const users = createUserRepository(prisma);
  const sessions = createSessionRepository(prisma);

  return {
    config,
    logger,
    tokens,
    passwords,
    authService: createAuthService({ users, sessions, tokens, passwords }),
    userService: createUserService({ users }),
    healthService: createHealthService({ checkDatabase: () => isDatabaseHealthy(prisma) }),
    exampleService: createExampleService(),
    sessions,
  };
}

export type Container = ReturnType<typeof createContainer>;
