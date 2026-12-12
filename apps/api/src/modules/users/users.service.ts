import {
  buildPaginationMeta,
  ERROR_CODES,
  ROLES,
  toSkipTake,
  type Paginated,
  type ListUsersQuery,
  type Role,
  type UpdateProfileInput,
  type UserDto,
} from '@repo/shared';
import { ConflictError, ForbiddenError, NotFoundError } from '../../errors';
import type { UserRecord, UserRepository } from './users.repository';

/**
 * Converts a database record into the public DTO. Fields are copied
 * explicitly (allow-list) so new secret columns can never leak by accident.
 */
export function toUserDto(user: UserRecord): UserDto {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    roles: user.roles,
    isActive: user.isActive,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

export interface UserService {
  getProfile(userId: string): Promise<UserDto>;
  updateProfile(userId: string, input: UpdateProfileInput): Promise<UserDto>;
  setRoles(actorId: string, targetId: string, roles: Role[]): Promise<UserDto>;
  listUsers(query: ListUsersQuery): Promise<Paginated<UserDto>>;
}

export function createUserService(deps: { users: UserRepository }): UserService {
  const { users } = deps;

  async function getActiveUser(userId: string) {
    const user = await users.findById(userId);
    if (!user) throw new NotFoundError('User not found');
    if (!user.isActive)
      throw new ForbiddenError('Account is disabled', ERROR_CODES.ACCOUNT_DISABLED);
    return user;
  }

  return {
    async getProfile(userId) {
      return toUserDto(await getActiveUser(userId));
    },

    async updateProfile(userId, input) {
      const user = await getActiveUser(userId);
      if (input.email && input.email !== user.email) {
        const existing = await users.findByEmail(input.email);
        if (existing) throw emailTakenError('Email is already in use');
      }
      const updated = await users.update(userId, {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.email !== undefined ? { email: input.email } : {}),
      });
      return toUserDto(updated);
    },

    async setRoles(actorId, targetId, roles) {
      const user = await users.findById(targetId);
      if (!user) throw new NotFoundError('User not found');
      // Don't let an admin lock themselves out.
      if (actorId === targetId && !roles.includes(ROLES.ADMIN)) {
        throw new ConflictError('You cannot remove your own admin role');
      }
      return toUserDto(await users.setRoles(targetId, roles));
    },

    async listUsers({ page, pageSize, search, role }) {
      const { items, total } = await users.list({
        ...toSkipTake(page, pageSize),
        ...(search ? { search } : {}),
        ...(role ? { role } : {}),
      });
      return {
        items: items.map(toUserDto),
        pagination: buildPaginationMeta(page, pageSize, total),
      };
    },
  };
}

function emailTakenError(message: string) {
  return new ConflictError(message, [{ path: 'email', message }]);
}
