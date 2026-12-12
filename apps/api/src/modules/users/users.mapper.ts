import type { UserDto } from '@repo/shared';
import type { UserRecord } from './users.types';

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
