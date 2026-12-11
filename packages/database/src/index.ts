/**
 * @repo/database: SERVER-ONLY.
 *
 * Never import this package from the web app or from browser-safe packages
 * (@repo/shared, @repo/validation, @repo/ui). Map Prisma models to DTOs from
 * @repo/shared before returning them from the API.
 */
export { createDatabaseClient, isDatabaseHealthy, parseDatabaseUrl } from './client';
export type { DatabaseClientOptions } from './client';
export { defaultEnvFiles, loadEnvFiles, repoRoot } from './env';
export { Prisma, PrismaClient, Role } from './generated/prisma/client';
export type { Session, User } from './generated/prisma/client';
