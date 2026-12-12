import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { createTestContainer } from '../helpers/test-container';

const password = 'Passw0rdOk';

function setup(options?: { databaseUp?: boolean }) {
  const ctx = createTestContainer(options);
  return { ...ctx, app: createApp(ctx.container) };
}

describe('HTTP API (in-memory repositories)', () => {
  it('returns a request id and the standard envelope', async () => {
    const { app } = setup();
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.headers['x-request-id']).toBeTruthy();
    expect(res.body).toMatchObject({ success: true, data: { status: 'ok' } });
  });

  it('reports 503 when the database is down', async () => {
    const { app } = setup({ databaseUp: false });
    const res = await request(app).get('/api/v1/ready');
    expect(res.status).toBe(503);
    expect(res.body.data.checks.database).toBe('down');
  });

  it('returns 404 with the error envelope for unknown routes', async () => {
    const { app } = setup();
    const res = await request(app).get('/api/v1/nope');
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ success: false, error: { code: 'NOT_FOUND' } });
    expect(res.body.error.requestId).toBeTruthy();
  });

  it('returns 400 for malformed JSON', async () => {
    const { app } = setup();
    const res = await request(app)
      .post('/api/v1/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email":');
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Malformed JSON body');
  });

  it('returns field details for validation errors', async () => {
    const { app } = setup();
    const res = await request(app).post('/api/v1/auth/register').send({ email: 'bad' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details.map((d: { path: string }) => d.path)).toEqual(
      expect.arrayContaining(['name', 'email', 'password']),
    );
  });

  it('ignores attempts to register as ADMIN', async () => {
    const { app } = setup();
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Sneaky', email: 'sneaky@example.com', password, role: 'ADMIN' });
    expect(res.status).toBe(400);
  });

  it('sets a hardened HttpOnly refresh cookie and never returns the token in JSON', async () => {
    const { app } = setup();
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Cookie User', email: 'cookie@example.com', password });
    expect(res.status).toBe(201);
    expect(res.headers['cache-control']).toBe('no-store');
    const cookie = String(res.headers['set-cookie']);
    expect(cookie).toMatch(/refresh_token=/);
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Lax/);
    expect(cookie).toMatch(/Path=\/api\/v1\/auth/);
    expect(JSON.stringify(res.body)).not.toContain('refreshToken');
    expect(res.body.data.user).not.toHaveProperty('passwordHash');
  });

  it('protects /users/me and /users (admin only)', async () => {
    const { app, users } = setup();
    const reg = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Plain User', email: 'plain@example.com', password });
    const token = reg.body.data.accessToken as string;

    expect((await request(app).get('/api/v1/users/me')).status).toBe(401);
    const me = await request(app).get('/api/v1/users/me').set('Authorization', `Bearer ${token}`);
    expect(me.body.data.email).toBe('plain@example.com');

    const list = await request(app).get('/api/v1/users').set('Authorization', `Bearer ${token}`);
    expect(list.status).toBe(403);

    // Promote and log in again → allowed.
    [...users.users.values()][0]!.roles = ['ADMIN'];
    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'plain@example.com', password });
    const adminList = await request(app)
      .get('/api/v1/users?page=1&pageSize=5')
      .set('Authorization', `Bearer ${login.body.data.accessToken}`);
    expect(adminList.status).toBe(200);
    expect(adminList.body.meta.pagination).toMatchObject({ page: 1, pageSize: 5, totalItems: 1 });
  });

  it('validates query strings (400 instead of 500)', async () => {
    const { app, tokens } = setup();
    const token = tokens.signAccessToken({ sub: 'x', roles: ['CITIZEN'] });
    const res = await request(app)
      .get('/api/v1/examples?pageSize=5000')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('serves paginated, filterable examples', async () => {
    const { app, tokens } = setup();
    const token = tokens.signAccessToken({ sub: 'x', roles: ['CITIZEN'] });
    const res = await request(app)
      .get('/api/v1/examples?category=beta&pageSize=5')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(5);
    expect(res.body.data.every((i: { category: string }) => i.category === 'beta')).toBe(true);
  });

  it('serves the OpenAPI document', async () => {
    const { app } = setup();
    const res = await request(app).get('/api/docs.json');
    expect(res.status).toBe(200);
    expect(Object.keys(res.body.paths)).toEqual(
      expect.arrayContaining([
        '/auth/login',
        '/users',
        '/users/me',
        '/examples',
        '/health',
        '/ready',
      ]),
    );
  });
});
