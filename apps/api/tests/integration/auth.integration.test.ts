import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PrismaClient } from '@repo/database';
import { createApp } from '../../src/app';
import { createContainer } from '../../src/container';
import { pino } from 'pino';
import { sha256 } from '../../src/utils/crypto';
import { createTestConfig } from '../helpers/config';
import { createTestPrisma, getTestDatabaseUrl, resetDatabase } from './database';

const CSRF = { 'X-Requested-With': 'XMLHttpRequest' };
const user = { name: 'Integration User', email: 'integration@example.com', password: 'Passw0rdOk' };

function refreshCookie(res: request.Response): string {
  const cookies = ([] as string[]).concat(res.headers['set-cookie'] ?? []);
  const cookie = cookies.find((c) => c.startsWith('refresh_token='));
  if (!cookie) throw new Error('No refresh cookie');
  return cookie.split(';')[0]!;
}

describe('Auth + users (MySQL integration)', () => {
  let prisma: PrismaClient;
  let app: Express;

  beforeAll(async () => {
    prisma = createTestPrisma();
    const config = createTestConfig({ DATABASE_URL: getTestDatabaseUrl() });
    app = createApp(createContainer({ config, prisma, logger: pino({ level: 'silent' }) }));
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
  });

  afterAll(async () => {
    await resetDatabase(prisma);
    await prisma.$disconnect();
  });

  it('reports ready when the database is reachable', async () => {
    const res = await request(app).get('/api/v1/ready');
    expect(res.status).toBe(200);
    expect(res.body.data.checks.database).toBe('up');
  });

  it('registers a CITIZEN (never ADMIN) and stores only hashes', async () => {
    const res = await request(app).post('/api/v1/auth/register').send(user);
    expect(res.status).toBe(201);
    expect(res.body.data.user.roles).toEqual(['CITIZEN']);

    const row = await prisma.user.findUniqueOrThrow({ where: { email: user.email } });
    expect(row.passwordHash).not.toContain(user.password);

    const token = refreshCookie(res).split('=')[1]!;
    const session = await prisma.session.findFirstOrThrow({ where: { userId: row.id } });
    expect(session.tokenHash).toBe(sha256(token));
  });

  it('rejects duplicate registration with 409', async () => {
    await request(app).post('/api/v1/auth/register').send(user);
    const res = await request(app).post('/api/v1/auth/register').send(user);
    expect(res.status).toBe(409);
  });

  it('logs in, accesses protected endpoints and updates the profile', async () => {
    await request(app).post('/api/v1/auth/register').send(user);
    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: user.password });
    expect(login.status).toBe(200);
    const auth = { Authorization: `Bearer ${login.body.data.accessToken}` };

    const me = await request(app).get('/api/v1/users/me').set(auth);
    expect(me.body.data.email).toBe(user.email);

    const updated = await request(app)
      .patch('/api/v1/users/me')
      .set(auth)
      .send({ name: 'Renamed User' });
    expect(updated.status).toBe(200);
    expect(updated.body.data.name).toBe('Renamed User');

    const forbidden = await request(app).get('/api/v1/users').set(auth);
    expect(forbidden.status).toBe(403);
  });

  it('rejects bad credentials', async () => {
    await request(app).post('/api/v1/auth/register').send(user);
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: 'Wrong123' });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('rotates refresh tokens and detects reuse', async () => {
    const reg = await request(app).post('/api/v1/auth/register').send(user);
    const first = refreshCookie(reg);

    const noCsrf = await request(app).post('/api/v1/auth/refresh').set('Cookie', first);
    expect(noCsrf.status).toBe(403);

    const rotated = await request(app).post('/api/v1/auth/refresh').set('Cookie', first).set(CSRF);
    expect(rotated.status).toBe(200);
    const second = refreshCookie(rotated);
    expect(second).not.toBe(first);

    // Simulate the grace window having passed, then replay the old token.
    await prisma.session.updateMany({
      where: { revokeReason: 'rotated' },
      data: { revokedAt: new Date(Date.now() - 60_000) },
    });
    const replay = await request(app).post('/api/v1/auth/refresh').set('Cookie', first).set(CSRF);
    expect(replay.status).toBe(401);

    // Whole family revoked → the newest token no longer works either.
    const afterTheft = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', second)
      .set(CSRF);
    expect(afterTheft.status).toBe(401);
  });

  it('logout revokes the session and clears the cookie', async () => {
    const reg = await request(app).post('/api/v1/auth/register').send(user);
    const cookie = refreshCookie(reg);
    const out = await request(app).post('/api/v1/auth/logout').set('Cookie', cookie).set(CSRF);
    expect(out.status).toBe(204);
    expect(String(out.headers['set-cookie'])).toMatch(/refresh_token=;/);

    const refresh = await request(app).post('/api/v1/auth/refresh').set('Cookie', cookie).set(CSRF);
    expect(refresh.status).toBe(401);
  });

  it('blocks disabled accounts', async () => {
    await request(app).post('/api/v1/auth/register').send(user);
    await prisma.user.update({ where: { email: user.email }, data: { status: 'INACTIVE' } });
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: user.password });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('ACCOUNT_DISABLED');
  });

  it('lets admins list users with pagination', async () => {
    for (let i = 0; i < 3; i++) {
      await request(app)
        .post('/api/v1/auth/register')
        .send({ ...user, email: `user${i}@example.com` });
    }
    await prisma.userRole.create({
      data: {
        user: { connect: { email: 'user0@example.com' } },
        role: { connect: { name: 'ADMIN' } },
      },
    });
    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'user0@example.com', password: user.password });

    const res = await request(app)
      .get('/api/v1/users?page=2&pageSize=2')
      .set('Authorization', `Bearer ${login.body.data.accessToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.meta.pagination).toMatchObject({ page: 2, totalItems: 3, totalPages: 2 });
    expect(res.body.data[0]).not.toHaveProperty('passwordHash');
  });
});
