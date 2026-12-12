import type { Express } from 'express';
import { pino } from 'pino';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PrismaClient } from '@repo/database';
import { createApp } from '../../src/app';
import { createContainer } from '../../src/container';
import { createTestConfig } from '../helpers/config';
import { createTestPrisma, getTestDatabaseUrl, resetDatabase } from './database';

const CSRF = { 'X-Requested-With': 'XMLHttpRequest' };
const password = 'Passw0rdOk';

describe('Assign roles (MySQL integration)', () => {
  let prisma: PrismaClient;
  let app: Express;
  let adminId: string;
  let adminToken: string;
  let citizenId: string;

  async function register(email: string) {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Test Person', email, password });
    return res.body.data as { user: { id: string }; accessToken: string };
  }

  beforeAll(() => {
    prisma = createTestPrisma();
    const config = createTestConfig({ DATABASE_URL: getTestDatabaseUrl() });
    app = createApp(createContainer({ config, prisma, logger: pino({ level: 'silent' }) }));
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    const admin = await register('admin@example.com');
    adminId = admin.user.id;
    await prisma.userRole.create({
      data: { user: { connect: { id: adminId } }, role: { connect: { name: 'ADMIN' } } },
    });
    // Log in again so the token carries the ADMIN role.
    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@example.com', password });
    adminToken = login.body.data.accessToken;
    citizenId = (await register('citizen@example.com')).user.id;
  });

  afterAll(async () => {
    await resetDatabase(prisma);
    await prisma.$disconnect();
  });

  const putRoles = (id: string, roles: unknown, token = adminToken) =>
    request(app)
      .put(`/api/v1/users/${id}/roles`)
      .set({ ...CSRF, Authorization: `Bearer ${token}` })
      .send({ roles });

  it('gives a user CAMP_MANAGER and lists them by role', async () => {
    const res = await putRoles(citizenId, ['CAMP_MANAGER']);
    expect(res.status).toBe(200);
    expect(res.body.data.roles).toEqual(['CAMP_MANAGER']);

    const list = await request(app)
      .get('/api/v1/users?role=CAMP_MANAGER')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(list.body.data.map((u: { id: string }) => u.id)).toEqual([citizenId]);
  });

  it.each([[[]], [['CAMP_MANAGER', 'CAMP_MANAGER']], [['BOSS']]])(
    'rejects %j with 400 and changes nothing',
    async (roles) => {
      expect((await putRoles(citizenId, roles)).status).toBe(400);
      const row = await prisma.userRole.findMany({ where: { userId: citizenId } });
      expect(row).toHaveLength(1);
    },
  );

  it('returns 404 for an unknown user', async () => {
    expect((await putRoles('does-not-exist', ['CITIZEN'])).status).toBe(404);
  });

  it('does not let an admin remove their own ADMIN role', async () => {
    expect((await putRoles(adminId, ['CITIZEN'])).status).toBe(409);
    const rows = await prisma.userRole.findMany({ where: { userId: adminId } });
    expect(rows).toHaveLength(2); // CITIZEN (from registration) + ADMIN, unchanged
  });

  it('returns 403 for a non-admin token', async () => {
    const citizen = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'citizen@example.com', password });
    const res = await putRoles(citizenId, ['ADMIN'], citizen.body.data.accessToken);
    expect(res.status).toBe(403);
  });
});
