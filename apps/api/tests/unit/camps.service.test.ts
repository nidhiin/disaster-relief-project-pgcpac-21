import { describe, expect, it } from 'vitest';
import type { Role } from '@repo/shared';
import { ForbiddenError, NotFoundError, ValidationError } from '../../src/errors';
import { createCampService } from '../../src/modules/camps/camps.service';
import type { UserRecord } from '../../src/modules/users/users.repository';
import {
  createInMemoryCampRepository,
  createInMemoryDisasterRepository,
  createInMemoryUserRepository,
} from '../helpers/in-memory-repositories';

function makeUser(id: string, name: string, roles: Role[]): UserRecord {
  return {
    id,
    name,
    email: `${name.toLowerCase()}@example.com`,
    passwordHash: 'hash',
    roles,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

async function setup() {
  const users = createInMemoryUserRepository([
    makeUser('m1', 'Maya', ['CAMP_MANAGER']),
    makeUser('m2', 'Nikhil', ['CAMP_MANAGER']),
    makeUser('c1', 'Citizen', ['CITIZEN']),
    makeUser('a1', 'Admin', ['ADMIN']),
  ]);
  const disasters = createInMemoryDisasterRepository();
  const disaster = await disasters.repo.create({
    name: 'Kerala floods',
    type: 'FLOOD',
    startDate: new Date('2026-08-01'),
    createdById: 'a1',
  });
  const area = await disasters.repo.createArea({
    disasterId: disaster.id,
    name: 'Riverside',
    latitude: 10.5,
    longitude: 76.2,
  });
  const camps = createInMemoryCampRepository(disasters.repo, users.repo);
  const service = createCampService({
    camps: camps.repo,
    disasters: disasters.repo,
    users: users.repo,
  });
  const input = {
    areaId: area.id,
    managerId: 'm1',
    name: 'Hall camp',
    address: '12 Main Road',
    latitude: 10.5,
    longitude: 76.2,
    capacity: 100,
    contactNumber: '9876543210',
  };
  return { service, input, area, disaster };
}

const page = { page: 1, pageSize: 10 };

describe('CampService.create', () => {
  it('returns availablePlaces equal to capacity and the area and manager names', async () => {
    const { service, input } = await setup();
    const camp = await service.create(input);
    expect(camp.availablePlaces).toBe(100);
    expect(camp.currentOccupancy).toBe(0);
    expect(camp).toMatchObject({ areaName: 'Riverside', managerName: 'Maya' });
  });

  it('rejects an unknown area', async () => {
    const { service, input } = await setup();
    await expect(service.create({ ...input, areaId: 'nope' })).rejects.toBeInstanceOf(
      ValidationError,
    );
  });

  it('rejects a manager without the CAMP_MANAGER role', async () => {
    const { service, input } = await setup();
    await expect(service.create({ ...input, managerId: 'c1' })).rejects.toBeInstanceOf(
      ValidationError,
    );
    await expect(service.create({ ...input, managerId: 'ghost' })).rejects.toBeInstanceOf(
      ValidationError,
    );
  });
});

describe('CampService.update', () => {
  it('refuses a capacity below the current occupancy', async () => {
    const { service, input } = await setup();
    const camp = await service.create(input);
    await service.setOccupancy({ userId: 'm1', roles: ['CAMP_MANAGER'] }, camp.id, 60);
    await expect(service.update(camp.id, { capacity: 50 })).rejects.toBeInstanceOf(ValidationError);
  });

  it('can deactivate a camp and change its manager', async () => {
    const { service, input } = await setup();
    const camp = await service.create(input);
    const updated = await service.update(camp.id, { status: 'INACTIVE', managerId: 'm2' });
    expect(updated).toMatchObject({ status: 'INACTIVE', managerName: 'Nikhil' });
  });

  it('throws NotFoundError for a missing camp', async () => {
    const { service } = await setup();
    await expect(service.update('missing', { name: 'New name' })).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });
});

describe('CampService.setOccupancy', () => {
  const manager = { userId: 'm1', roles: ['CAMP_MANAGER'] as Role[] };

  it('rejects a value above capacity and keeps the old one', async () => {
    const { service, input } = await setup();
    const camp = await service.create(input);
    await service.setOccupancy(manager, camp.id, 40);
    await expect(service.setOccupancy(manager, camp.id, 101)).rejects.toBeInstanceOf(
      ValidationError,
    );
    expect((await service.get(camp.id)).currentOccupancy).toBe(40);
  });

  it("allows the camp's own manager and updates availablePlaces", async () => {
    const { service, input } = await setup();
    const camp = await service.create(input);
    const updated = await service.setOccupancy(manager, camp.id, 40);
    expect(updated).toMatchObject({ currentOccupancy: 40, availablePlaces: 60 });
  });

  it('forbids a different manager', async () => {
    const { service, input } = await setup();
    const camp = await service.create(input);
    const other = { userId: 'm2', roles: ['CAMP_MANAGER'] as Role[] };
    await expect(service.setOccupancy(other, camp.id, 10)).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('allows an admin', async () => {
    const { service, input } = await setup();
    const camp = await service.create(input);
    const admin = { userId: 'a1', roles: ['ADMIN'] as Role[] };
    expect((await service.setOccupancy(admin, camp.id, 10)).currentOccupancy).toBe(10);
  });
});

describe('CampService.list', () => {
  it('filters by status and areaId', async () => {
    const { service, input, area } = await setup();
    const a = await service.create(input);
    await service.create({ ...input, name: 'Second camp' });
    await service.update(a.id, { status: 'INACTIVE' });
    const active = await service.list({ ...page, status: 'ACTIVE', areaId: area.id });
    expect(active.items.map((c) => c.name)).toEqual(['Second camp']);
  });
});
