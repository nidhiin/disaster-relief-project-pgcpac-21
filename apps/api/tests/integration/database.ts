import { createDatabaseClient, loadEnvFiles, type PrismaClient } from '@repo/database';

/**
 * Returns the integration-test database URL and REFUSES to continue unless
 * the database name ends with "_test". This makes it impossible to wipe a
 * developer's real database by accident.
 */
export function getTestDatabaseUrl(): string {
  loadEnvFiles();
  const url = process.env['DATABASE_URL_TEST'];
  if (!url) {
    throw new Error(
      'DATABASE_URL_TEST is not set. Add it to apps/api/.env (see .env.example); its database name must end with "_test".',
    );
  }
  const name = new URL(url).pathname.replace(/^\//, '');
  if (!name.endsWith('_test')) {
    throw new Error(
      `Refusing to run integration tests against "${name}": the database name must end with "_test".`,
    );
  }
  if (url === process.env['DATABASE_URL']) {
    throw new Error('DATABASE_URL_TEST must be different from DATABASE_URL.');
  }
  return url;
}

export function createTestPrisma(): PrismaClient {
  return createDatabaseClient({ url: getTestDatabaseUrl(), connectionLimit: 5 });
}

/** Deletes all rows (children first). Only ever called on the guarded test database. */
export async function resetDatabase(prisma: PrismaClient): Promise<void> {
  getTestDatabaseUrl();
  await prisma.reliefCamp.deleteMany();
  await prisma.affectedArea.deleteMany();
  await prisma.disaster.deleteMany();
  await prisma.session.deleteMany();
  await prisma.user.deleteMany();
}
