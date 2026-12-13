import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { Role } from '@repo/shared';
import { createApp } from '../../src/app';
import { createTestContainer } from '../helpers/test-container';

function setup() {
  const ctx = createTestContainer();
  const tokenFor = (role: Role) => ctx.tokens.signAccessToken({ sub: `${role}-1`, roles: [role] });
  return { ...ctx, app: createApp(ctx.container), tokenFor };
}

const body = { name: 'Kerala floods', type: 'FLOOD', startDate: '2026-08-01' };
const CSRF = { 'X-Requested-With': 'XMLHttpRequest' };

describe('/disasters (HTTP)', () => {
  it('needs a token', async () => {
    const { app } = setup();
    expect((await request(app).get('/api/v1/disasters')).status).toBe(401);
  });

  it('lets a citizen read but not write', async () => {
    const { app, tokenFor } = setup();
    const auth = { Authorization: `Bearer ${tokenFor('CITIZEN')}`, ...CSRF };
    expect((await request(app).get('/api/v1/disasters').set(auth)).status).toBe(200);
    expect((await request(app).post('/api/v1/disasters').set(auth).send(body)).status).toBe(403);
  });

  it('lets an admin register a disaster and add an area', async () => {
    const { app, tokenFor } = setup();
    const auth = { Authorization: `Bearer ${tokenFor('ADMIN')}`, ...CSRF };
    const created = await request(app).post('/api/v1/disasters').set(auth).send(body);
    expect(created.status).toBe(201);
    expect(created.body.data.createdById).toBe('ADMIN-1');

    const id = created.body.data.id as string;
    const area = await request(app)
      .post(`/api/v1/disasters/${id}/areas`)
      .set(auth)
      .send({ name: 'Riverside', latitude: 10.5, longitude: 76.2 });
    expect(area.status).toBe(201);

    const detail = await request(app).get(`/api/v1/disasters/${id}`).set(auth);
    expect(detail.body.data.areas).toHaveLength(1);
  });

  it('stores the radius of an area, and returns null when there is none', async () => {
    const { app, tokenFor } = setup();
    const auth = { Authorization: `Bearer ${tokenFor('ADMIN')}`, ...CSRF };
    const created = await request(app).post('/api/v1/disasters').set(auth).send(body);
    const url = `/api/v1/disasters/${created.body.data.id}/areas`;

    const withRadius = await request(app)
      .post(url)
      .set(auth)
      .send({ name: 'Riverside', latitude: 10.5, longitude: 76.2, radiusKm: 12.5 });
    const without = await request(app)
      .post(url)
      .set(auth)
      .send({ name: 'Old Town', latitude: 10.6, longitude: 76.3 });

    expect(withRadius.body.data.radiusKm).toBe(12.5);
    expect(without.body.data.radiusKm).toBeNull();
  });

  it('rejects latitude 91 with 400', async () => {
    const { app, tokenFor } = setup();
    const auth = { Authorization: `Bearer ${tokenFor('ADMIN')}`, ...CSRF };
    const created = await request(app).post('/api/v1/disasters').set(auth).send(body);
    const res = await request(app)
      .post(`/api/v1/disasters/${created.body.data.id}/areas`)
      .set(auth)
      .send({ name: 'Nowhere', latitude: 91, longitude: 76.2 });
    expect(res.status).toBe(400);
  });

  it('rejects an empty update with 400', async () => {
    const { app, tokenFor } = setup();
    const auth = { Authorization: `Bearer ${tokenFor('ADMIN')}`, ...CSRF };
    const created = await request(app).post('/api/v1/disasters').set(auth).send(body);
    const res = await request(app)
      .patch(`/api/v1/disasters/${created.body.data.id}`)
      .set(auth)
      .send({});
    expect(res.status).toBe(400);
  });
});
