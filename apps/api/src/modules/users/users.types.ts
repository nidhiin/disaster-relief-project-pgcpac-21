import type { Role } from '@repo/shared';

/** Internal user record (includes the password hash, never sent to clients). */
export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  roles: Role[];
  /** Derived from `status === 'ACTIVE'`. */
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateUserData {
  name: string;
  email: string;
  passwordHash: string;
  roles: Role[];
}

export interface UpdateUserData {
  name?: string;
  email?: string;
}

export interface ListUsersParams {
  skip: number;
  take: number;
  search?: string;
  role?: Role;
}
