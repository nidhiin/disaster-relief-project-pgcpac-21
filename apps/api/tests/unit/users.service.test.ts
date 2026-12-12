import { describe, expect, it } from 'vitest';
import type { Role } from '@repo/shared';
import { ConflictError, NotFoundError } from '../../src/errors';
import { createUserService } from '../../src/modules/users/users.service';
import type { UserRecord } from '../../src/modules/users/users.repository';
import { createInMemoryUserRepository } from '../helpers/in-memory-repositories';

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

function setup() {
  const { repo, users } = createInMemoryUserRepository([
    makeUser('1', 'Asha', ['CITIZEN']),
    makeUser('2', 'Bela', ['CAMP_MANAGER']),
    makeUser('3', 'Chen', ['CAMP_MANAGER', 'VOLUNTEER']),
    makeUser('4', 'Admin', ['ADMIN']),
  ]);
  return { service: createUserService({ users: repo }), users };
}

describe('listUsers', () => {
  it('filters by role', async () => {
    const { service } = setup();
    const result = await service.listUsers({ page: 1, pageSize: 10, role: 'CAMP_MANAGER' });
    expect(result.items.map((u) => u.name).sort()).toEqual(['Bela', 'Chen']);
  });

  it('combines role and search', async () => {
    const { service } = setup();
    const result = await service.listUsers({
      page: 1,
      pageSize: 10,
      role: 'CAMP_MANAGER',
      search: 'Chen',
    });
    expect(result.items.map((u) => u.name)).toEqual(['Chen']);
  });
});

describe('setRoles', () => {
  it('replaces the roles', async () => {
    const { service } = setup();
    const result = await service.setRoles('4', '1', ['CAMP_MANAGER', 'VOLUNTEER']);
    expect(result.roles).toEqual(['CAMP_MANAGER', 'VOLUNTEER']);
  });

  it('throws NotFoundError for an unknown user', async () => {
    const { service } = setup();
    await expect(service.setRoles('4', 'missing', ['CITIZEN'])).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });

  it("refuses to remove the actor's own ADMIN role", async () => {
    const { service, users } = setup();
    await expect(service.setRoles('4', '4', ['CITIZEN'])).rejects.toBeInstanceOf(ConflictError);
    expect(users.get('4')!.roles).toEqual(['ADMIN']);
  });
});
