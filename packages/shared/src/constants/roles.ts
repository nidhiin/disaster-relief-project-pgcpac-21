/**
 * Application roles. A user can hold several. Keep in sync with the rows of the
 * `roles` table (inserted by the initial migration in `packages/database/prisma/migrations`).
 *
 *   ADMIN         relief authority: manages disasters, camps, volunteers and SOS priority
 *   CAMP_MANAGER  runs one or more relief camps, their stock and distribution
 *   VOLUNTEER     verified helper who takes SOS assignments
 *   CITIZEN       default for public registration: raises SOS requests
 */
export const ROLES = {
  ADMIN: 'ADMIN',
  CAMP_MANAGER: 'CAMP_MANAGER',
  VOLUNTEER: 'VOLUNTEER',
  CITIZEN: 'CITIZEN',
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const ALL_ROLES: readonly Role[] = Object.values(ROLES);

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ALL_ROLES as readonly string[]).includes(value);
}
