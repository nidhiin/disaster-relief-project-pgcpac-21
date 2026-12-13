import type { Express } from 'express';
import { pino } from 'pino';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PrismaClient } from '@repo/database';
import type { Role } from '@repo/shared';
import { createApp } from '../../src/app';
import { createContainer } from '../../src/container';
import { createTestConfig } from '../helpers/config';
import { createTestPrisma, getTestDatabaseUrl, resetDatabase } from './database';

const CSRF = { 'X-Requested-With': 'XMLHttpRequest' };
const password = 'Passw0rdOk';

describe('Disasters, areas and camps (MySQL integration)', () => {
  let prisma: PrismaClient;
  let app: Express;
  let admin: Record<string, string>;
  let manager: { id: string; headers: Record<string, string> };
  let otherManager: Record<string, string>;
  let citizen: { id: string; headers: Record<string, string> };

  /** Registers a user, gives them `role` (if any), and returns their id and request headers. */
  async function createUser(email: string, role?: Role) {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Test Person', email, password });
    const id = res.body.data.user.id as string;
    if (role) {
      await prisma.userRole.create({
        data: { user: { connect: { id } }, role: { connect: { name: role } } },
      });
    }
    // Log in (again) so the token carries the new role.
    const login = await request(app).post('/api/v1/auth/login').send({ email, password });
    const headers = { ...CSRF, Authorization: `Bearer ${login.body.data.accessToken}` };
    return { id, headers };
  }

  async function createCamp() {
    const disaster = await request(app)
      .post('/api/v1/disasters')
      .set(admin)
      .send({ name: 'Kerala floods', type: 'FLOOD', startDate: '2026-08-01' });
    const area = await request(app)
      .post(`/api/v1/disasters/${disaster.body.data.id}/areas`)
      .set(admin)
      .send({ name: 'Riverside', latitude: 10.5, longitude: 76.2 });
    return request(app).post('/api/v1/camps').set(admin).send({
      areaId: area.body.data.id,
      managerId: manager.id,
      name: 'Hall camp',
      address: '12 Main Road',
      latitude: 10.5,
      longitude: 76.2,
      capacity: 100,
      contactNumber: '9876543210',
    });
  }

  beforeAll(() => {
    prisma = createTestPrisma();
    const config = createTestConfig({ DATABASE_URL: getTestDatabaseUrl() });
    app = createApp(createContainer({ config, prisma, logger: pino({ level: 'silent' }) }));
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    admin = (await createUser('admin@example.com', 'ADMIN')).headers;
    manager = await createUser('manager@example.com', 'CAMP_MANAGER');
    otherManager = (await createUser('other@example.com', 'CAMP_MANAGER')).headers;
    citizen = await createUser('citizen@example.com');
  });

  afterAll(async () => {
    await resetDatabase(prisma);
    await prisma.$disconnect();
  });

  it('AC-04: registers a disaster with two areas and lists them', async () => {
    const disaster = await request(app)
      .post('/api/v1/disasters')
      .set(admin)
      .send({ name: 'Kerala floods', type: 'FLOOD', severity: 'HIGH', startDate: '2026-08-01' });
    expect(disaster.status).toBe(201);
    const id = disaster.body.data.id as string;

    for (const name of ['Riverside', 'Old Town']) {
      const area = await request(app)
        .post(`/api/v1/disasters/${id}/areas`)
        .set(admin)
        .send({ name, latitude: 10.5, longitude: 76.2, affectedPopulation: 1200, radiusKm: 3.5 });
      expect(area.status).toBe(201);
      expect(area.body.data.latitude).toBe(10.5); // a number, not a Decimal string
      expect(area.body.data.radiusKm).toBe(3.5);
    }

    const detail = await request(app).get(`/api/v1/disasters/${id}`).set(citizen.headers);
    expect(detail.body.data.areas.map((a: { name: string }) => a.name)).toEqual([
      'Riverside',
      'Old Town',
    ]);
    const list = await request(app).get('/api/v1/disasters?status=ACTIVE').set(citizen.headers);
    expect(list.body.data).toHaveLength(1);
  });

  it('closes a disaster and sets the end date', async () => {
    const disaster = await request(app)
      .post('/api/v1/disasters')
      .set(admin)
      .send({ name: 'Cyclone', type: 'CYCLONE', startDate: '2026-08-01' });
    const closed = await request(app)
      .patch(`/api/v1/disasters/${disaster.body.data.id}`)
      .set(admin)
      .send({ status: 'CLOSED' });
    expect(closed.body.data.status).toBe('CLOSED');
    expect(closed.body.data.endDate).not.toBeNull();
  });

  it('AC-05: registers a camp in an area and finds it in the list', async () => {
    const camp = await createCamp();
    expect(camp.status).toBe(201);
    expect(camp.body.data).toMatchObject({
      areaName: 'Riverside',
      disasterName: 'Kerala floods',
      managerName: 'Test Person',
      availablePlaces: 100,
    });

    const list = await request(app).get('/api/v1/camps?search=Hall').set(citizen.headers);
    expect(list.body.data).toHaveLength(1);
  });

  it('AC-06: rejects occupancy above capacity and keeps the old value', async () => {
    const camp = await createCamp();
    const id = camp.body.data.id as string;

    const tooMany = await request(app)
      .patch(`/api/v1/camps/${id}/occupancy`)
      .set(manager.headers)
      .send({ currentOccupancy: 150 });
    expect(tooMany.status).toBe(400);

    const ok = await request(app)
      .patch(`/api/v1/camps/${id}/occupancy`)
      .set(manager.headers)
      .send({ currentOccupancy: 30 });
    expect(ok.body.data).toMatchObject({ currentOccupancy: 30, availablePlaces: 70 });

    const stillThirty = await request(app)
      .patch(`/api/v1/camps/${id}/occupancy`)
      .set(manager.headers)
      .send({ currentOccupancy: 101 });
    expect(stillThirty.status).toBe(400);
    const current = await request(app).get(`/api/v1/camps/${id}`).set(citizen.headers);
    expect(current.body.data.currentOccupancy).toBe(30);
  });

  it("forbids another manager and citizens from changing a camp's occupancy", async () => {
    const camp = await createCamp();
    const url = `/api/v1/camps/${camp.body.data.id}/occupancy`;
    const body = { currentOccupancy: 5 };
    expect((await request(app).patch(url).set(otherManager).send(body)).status).toBe(403);
    expect((await request(app).patch(url).set(citizen.headers).send(body)).status).toBe(403);
  });

  it('rejects a manager without the CAMP_MANAGER role', async () => {
    const created = await createCamp();
    const res = await request(app).post('/api/v1/camps').set(admin).send({
      areaId: created.body.data.areaId,
      managerId: citizen.id,
      name: 'Second camp',
      address: '1 Side Street',
      latitude: 10.5,
      longitude: 76.2,
      capacity: 50,
      contactNumber: '9876543211',
    });
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].path).toBe('managerId');
  });

  it('does not allow lowering capacity below the current occupancy', async () => {
    const camp = await createCamp();
    const id = camp.body.data.id as string;
    await request(app)
      .patch(`/api/v1/camps/${id}/occupancy`)
      .set(manager.headers)
      .send({ currentOccupancy: 60 });
    const res = await request(app).patch(`/api/v1/camps/${id}`).set(admin).send({ capacity: 50 });
    expect(res.status).toBe(400);
  });

  it('deactivates a camp instead of deleting it', async () => {
    const camp = await createCamp();
    const id = camp.body.data.id as string;
    const res = await request(app)
      .patch(`/api/v1/camps/${id}`)
      .set(admin)
      .send({ status: 'INACTIVE' });
    expect(res.body.data.status).toBe('INACTIVE');
    expect((await request(app).delete(`/api/v1/camps/${id}`).set(admin)).status).toBe(404);
  });
});
