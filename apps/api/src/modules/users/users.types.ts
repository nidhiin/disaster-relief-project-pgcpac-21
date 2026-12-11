import type { Role } from '@repo/shared';

/** Internal user record (includes the password hash, never sent to clients). */
export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateUserData {
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
}

export interface UpdateUserData {
  name?: string;
  email?: string;
}

export interface ListUsersParams {
  skip: number;
  take: number;
  search?: string;
}
