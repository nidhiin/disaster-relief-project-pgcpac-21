import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { createTestContainer } from '../helpers/test-container';

function setup() {
  const ctx = createTestContainer();
  const adminToken = ctx.tokens.signAccessToken({ sub: 'admin-1', roles: ['ADMIN'] });
  return { ...ctx, app: createApp(ctx.container), adminToken };
}

describe('GET /users role filter (HTTP)', () => {
  it('rejects an unknown role with 400', async () => {
    const { app, adminToken } = setup();
    const res = await request(app)
      .get('/api/v1/users?role=NOT_A_ROLE')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(400);
  });
});

describe('PUT /users/:id/roles (HTTP)', () => {
  const put = (app: ReturnType<typeof setup>['app'], id: string, token: string, body: unknown) =>
    request(app)
      .put(`/api/v1/users/${id}/roles`)
      .set('Authorization', `Bearer ${token}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send(body as object);

  it.each([[[]], [['CAMP_MANAGER', 'CAMP_MANAGER']], [['BOSS']]])(
    'rejects invalid roles %j with 400',
    async (roles) => {
      const { app, adminToken } = setup();
      expect((await put(app, 'u1', adminToken, { roles })).status).toBe(400);
    },
  );

  it('returns 403 for a non-admin', async () => {
    const { app, tokens } = setup();
    const token = tokens.signAccessToken({ sub: 'm1', roles: ['CAMP_MANAGER'] });
    expect((await put(app, 'u1', token, { roles: ['CITIZEN'] })).status).toBe(403);
  });

  it('returns 404 for an unknown user', async () => {
    const { app, adminToken } = setup();
    expect((await put(app, 'nobody', adminToken, { roles: ['CITIZEN'] })).status).toBe(404);
  });
});
