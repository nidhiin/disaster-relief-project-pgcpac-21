import type { PrismaClient } from '@repo/database';
import { ROLES } from '@repo/shared';
import type { Logger } from './config/logger';
import type { PasswordHasher } from './utils/password';

const MIN_PASSWORD_LENGTH = 12;

/**
 * Creates the FIRST administrator from environment variables, for hosts without a shell
 * (the dev seed refuses to run in production).
 *
 *   BOOTSTRAP_ADMIN_EMAIL, BOOTSTRAP_ADMIN_PASSWORD (min 12 chars), BOOTSTRAP_ADMIN_NAME
 *
 * Safe to leave configured: it only ever CREATES the account when that email does not
 * exist yet. It never changes an existing user's password or roles. Remove the variables
 * once the account exists.
 */
export async function bootstrapAdmin(
  deps: { prisma: PrismaClient; passwords: PasswordHasher; logger: Logger },
  env: NodeJS.ProcessEnv = process.env,
): Promise<void> {
  const { prisma, passwords, logger } = deps;
  const email = env['BOOTSTRAP_ADMIN_EMAIL']?.trim().toLowerCase();
  const password = env['BOOTSTRAP_ADMIN_PASSWORD'];
  if (!email && !password) return;

  if (!email || !password) {
    logger.warn(
      'Admin bootstrap skipped: set BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD together.',
    );
    return;
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    logger.warn(
      `Admin bootstrap skipped: BOOTSTRAP_ADMIN_PASSWORD must be at least ${MIN_PASSWORD_LENGTH} characters.`,
    );
    return;
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    logger.info('Admin bootstrap: account already exists, leaving it unchanged.');
    return;
  }

  await prisma.user.create({
    data: {
      name: env['BOOTSTRAP_ADMIN_NAME']?.trim() || 'Administrator',
      email,
      passwordHash: await passwords.hash(password),
      userRoles: { create: [{ role: { connect: { name: ROLES.ADMIN } } }] },
    },
  });
  logger.info(
    'Admin bootstrap: administrator account created. Remove BOOTSTRAP_ADMIN_* from the environment.',
  );
}
