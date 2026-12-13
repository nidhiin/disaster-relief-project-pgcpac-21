/**
 * Development seed. Idempotent: safe to run many times; it never deletes data.
 *
 * The administrator account is created ONLY when SEED_ADMIN_EMAIL and
 * SEED_ADMIN_PASSWORD are explicitly configured.
 */
import bcrypt from 'bcryptjs';
import { createDatabaseClient } from '../src/client';
import { loadEnvFiles } from '../src/env';

loadEnvFiles();

const BCRYPT_ROUNDS = Number(process.env['BCRYPT_ROUNDS'] ?? 12);

async function main(): Promise<void> {
  if (process.env['NODE_ENV'] === 'production') {
    throw new Error('Refusing to run the development seed with NODE_ENV=production.');
  }
  const url = process.env['DATABASE_URL'];
  if (!url) throw new Error('DATABASE_URL is not set. Run `npm run setup` first.');

  const prisma = createDatabaseClient({ url });
  try {
    // Roles are inserted by a migration; fail early with a clear message if they are missing.
    const roleRows = await prisma.role.findMany();
    const roleId = (name: string) => {
      const row = roleRows.find((r) => r.name === name);
      if (!row) throw new Error(`Role ${name} is missing. Run \`npm run db:migrate\` first.`);
      return row.id;
    };

    const adminEmail = process.env['SEED_ADMIN_EMAIL']?.trim().toLowerCase();
    const adminPassword = process.env['SEED_ADMIN_PASSWORD'];
    const adminName = process.env['SEED_ADMIN_NAME']?.trim() || 'Administrator';

    if (adminEmail && adminPassword) {
      const existing = await prisma.user.findUnique({ where: { email: adminEmail } });
      if (existing) {
        console.info(`• Admin ${adminEmail} already exists, leaving it unchanged.`);
      } else {
        await prisma.user.create({
          data: {
            name: adminName,
            email: adminEmail,
            passwordHash: await bcrypt.hash(adminPassword, BCRYPT_ROUNDS),
            userRoles: { create: [{ roleId: roleId('ADMIN') }] },
          },
        });
        console.info(`✓ Created admin ${adminEmail}`);
      }
    } else {
      console.info('• SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD not set: skipping admin account.');
    }

    // Fictional demo users (password: SEED_DEMO_PASSWORD) so lists and pagination have data.
    const demoPassword = process.env['SEED_DEMO_PASSWORD'];
    if (demoPassword) {
      const passwordHash = await bcrypt.hash(demoPassword, BCRYPT_ROUNDS);
      const { count: created } = await prisma.user.createMany({
        data: Array.from({ length: 15 }, (_, i) => ({
          name: `Demo User ${i + 1}`,
          email: `demo.user${i + 1}@example.com`,
          passwordHash,
        })),
        skipDuplicates: true, // never touches existing rows
      });
      // Give every demo user the CITIZEN role (skipDuplicates keeps this idempotent).
      const demoUsers = await prisma.user.findMany({
        where: { email: { startsWith: 'demo.user', endsWith: '@example.com' } },
        select: { id: true },
      });
      await prisma.userRole.createMany({
        data: demoUsers.map((u) => ({ userId: u.id, roleId: roleId('CITIZEN') })),
        skipDuplicates: true,
      });
      // A demo camp manager, so there is someone to assign camps to.
      await prisma.user.upsert({
        where: { email: 'manager@example.com' },
        update: {},
        create: {
          name: 'Demo Camp Manager',
          email: 'manager@example.com',
          passwordHash,
          userRoles: { create: [{ roleId: roleId('CAMP_MANAGER') }] },
        },
      });
      console.info(`✓ Demo users ready (${created} new).`);
    } else {
      console.info('• SEED_DEMO_PASSWORD not set: skipping demo users.');
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
