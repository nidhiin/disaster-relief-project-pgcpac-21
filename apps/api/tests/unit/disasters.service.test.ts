import { describe, expect, it } from 'vitest';
import { NotFoundError, ValidationError } from '../../src/errors';
import { createDisasterService } from '../../src/modules/disasters/disasters.service';
import { createInMemoryDisasterRepository } from '../helpers/in-memory-repositories';

function setup() {
  const { repo, disasters } = createInMemoryDisasterRepository();
  return { service: createDisasterService({ disasters: repo }), disasters };
}

const flood = { name: 'Kerala floods', type: 'FLOOD' as const, startDate: new Date('2026-08-01') };
const area = { name: 'Riverside', latitude: 10.5, longitude: 76.2 };
const page = { page: 1, pageSize: 10 };

describe('DisasterService', () => {
  it('create stores createdById from the actor', async () => {
    const { service } = setup();
    const created = await service.create('admin-1', flood);
    expect(created.createdById).toBe('admin-1');
    expect(created.status).toBe('ACTIVE');
  });

  it('update with status CLOSED and no endDate sets the endDate', async () => {
    const { service } = setup();
    const { id } = await service.create('admin-1', flood);
    const closed = await service.update(id, { status: 'CLOSED' });
    expect(closed.status).toBe('CLOSED');
    expect(closed.endDate).not.toBeNull();
  });

  it('update keeps an endDate that was given when closing', async () => {
    const { service } = setup();
    const { id } = await service.create('admin-1', flood);
    const closed = await service.update(id, { status: 'CLOSED', endDate: new Date('2026-09-01') });
    expect(closed.endDate).toBe(new Date('2026-09-01').toISOString());
  });

  it('update rejects an endDate before the start date', async () => {
    const { service } = setup();
    const { id } = await service.create('admin-1', flood);
    await expect(service.update(id, { endDate: new Date('2026-07-01') })).rejects.toBeInstanceOf(
      ValidationError,
    );
  });

  it('update on a missing disaster throws NotFoundError', async () => {
    const { service } = setup();
    await expect(service.update('missing', { name: 'x y' })).rejects.toBeInstanceOf(NotFoundError);
  });

  it('createArea on a missing disaster throws NotFoundError', async () => {
    const { service } = setup();
    await expect(service.createArea('missing', area)).rejects.toBeInstanceOf(NotFoundError);
  });

  it('list filters by status and type', async () => {
    const { service } = setup();
    const a = await service.create('admin-1', flood);
    await service.create('admin-1', { ...flood, name: 'Quake', type: 'EARTHQUAKE' as const });
    await service.update(a.id, { status: 'CLOSED' });
    const closedFloods = await service.list({ ...page, status: 'CLOSED', type: 'FLOOD' });
    expect(closedFloods.items.map((d) => d.name)).toEqual(['Kerala floods']);
    const active = await service.list({ ...page, status: 'ACTIVE' });
    expect(active.items.map((d) => d.name)).toEqual(['Quake']);
  });

  it('get returns the disaster with its areas', async () => {
    const { service } = setup();
    const { id } = await service.create('admin-1', flood);
    await service.createArea(id, area);
    await service.createArea(id, { ...area, name: 'Old Town' });
    const detail = await service.get(id);
    expect(detail.areas.map((a) => a.name)).toEqual(['Riverside', 'Old Town']);
  });
});
