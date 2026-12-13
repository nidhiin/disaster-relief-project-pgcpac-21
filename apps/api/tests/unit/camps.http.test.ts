import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { Role } from '@repo/shared';
import { createApp } from '../../src/app';
import { createTestContainer } from '../helpers/test-container';

const CSRF = { 'X-Requested-With': 'XMLHttpRequest' };

async function setup() {
  const ctx = createTestContainer();
  const manager = await ctx.users.repo.create({
    name: 'Maya',
    email: 'maya@example.com',
    passwordHash: 'hash',
    roles: ['CAMP_MANAGER'],
  });
  const disaster = await ctx.disasters.repo.create({
    name: 'Kerala floods',
    type: 'FLOOD',
    startDate: new Date('2026-08-01'),
    createdById: 'admin-1',
  });
  const area = await ctx.disasters.repo.createArea({
    disasterId: disaster.id,
    name: 'Riverside',
    latitude: 10.5,
    longitude: 76.2,
  });
  const tokenFor = (role: Role, sub = `${role}-1`) =>
    ctx.tokens.signAccessToken({ sub, roles: [role] });
  const camp = {
    areaId: area.id,
    managerId: manager.id,
    name: 'Hall camp',
    address: '12 Main Road',
    latitude: 10.5,
    longitude: 76.2,
    capacity: 100,
    contactNumber: '9876543210',
  };
  return { ...ctx, app: createApp(ctx.container), tokenFor, manager, camp };
}

describe('/camps (HTTP)', () => {
  it('needs a token', async () => {
    const { app } = await setup();
    expect((await request(app).get('/api/v1/camps')).status).toBe(401);
  });

  it('forbids a citizen from registering a camp', async () => {
    const { app, tokenFor, camp } = await setup();
    const res = await request(app)
      .post('/api/v1/camps')
      .set({ Authorization: `Bearer ${tokenFor('CITIZEN')}`, ...CSRF })
      .send(camp);
    expect(res.status).toBe(403);
  });

  it('lets an admin register a camp that everyone signed in can read', async () => {
    const { app, tokenFor, camp } = await setup();
    const admin = { Authorization: `Bearer ${tokenFor('ADMIN')}`, ...CSRF };
    const created = await request(app).post('/api/v1/camps').set(admin).send(camp);
    expect(created.status).toBe(201);

    const citizen = { Authorization: `Bearer ${tokenFor('CITIZEN')}` };
    const list = await request(app).get('/api/v1/camps').set(citizen);
    expect(list.body.data).toHaveLength(1);
    const one = await request(app).get(`/api/v1/camps/${created.body.data.id}`).set(citizen);
    expect(one.body.data.availablePlaces).toBe(100);
  });

  it('rejects negative occupancy with 400 and lets the manager set a valid one', async () => {
    const { app, tokenFor, camp, manager } = await setup();
    const admin = { Authorization: `Bearer ${tokenFor('ADMIN')}`, ...CSRF };
    const created = await request(app).post('/api/v1/camps').set(admin).send(camp);
    const id = created.body.data.id as string;

    const asManager = { Authorization: `Bearer ${tokenFor('CAMP_MANAGER', manager.id)}`, ...CSRF };
    const bad = await request(app)
      .patch(`/api/v1/camps/${id}/occupancy`)
      .set(asManager)
      .send({ currentOccupancy: -1 });
    expect(bad.status).toBe(400);

    const good = await request(app)
      .patch(`/api/v1/camps/${id}/occupancy`)
      .set(asManager)
      .send({ currentOccupancy: 25 });
    expect(good.status).toBe(200);
    expect(good.body.data.currentOccupancy).toBe(25);
  });

  it('forbids another manager from changing the occupancy', async () => {
    const { app, tokenFor, camp } = await setup();
    const admin = { Authorization: `Bearer ${tokenFor('ADMIN')}`, ...CSRF };
    const created = await request(app).post('/api/v1/camps').set(admin).send(camp);
    const res = await request(app)
      .patch(`/api/v1/camps/${created.body.data.id}/occupancy`)
      .set({ Authorization: `Bearer ${tokenFor('CAMP_MANAGER', 'someone-else')}`, ...CSRF })
      .send({ currentOccupancy: 5 });
    expect(res.status).toBe(403);
  });
});
