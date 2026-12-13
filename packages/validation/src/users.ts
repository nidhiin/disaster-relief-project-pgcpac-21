import { ALL_ROLES, type Role } from '@repo/shared';
import { z } from 'zod';
import { emailSchema, nameSchema, paginationSchema } from './common';

/** PATCH /users/me. Role and isActive are intentionally NOT editable here. */
export const updateProfileSchema = z
  .strictObject({
    name: nameSchema.optional(),
    email: emailSchema.optional(),
  })
  .refine((data) => data.name !== undefined || data.email !== undefined, {
    error: 'Provide at least one field to update',
  });

const roleSchema = z.enum(ALL_ROLES as [Role, ...Role[]]);

export const listUsersQuerySchema = paginationSchema.extend({
  search: z.string().trim().max(100).optional(),
  role: roleSchema.optional(),
});

/** PUT /users/:id/roles: the full new list of roles for a user. */
export const setRolesSchema = z.strictObject({
  roles: z
    .array(roleSchema)
    .min(1, { error: 'Choose at least one role' })
    .refine((roles) => new Set(roles).size === roles.length, { error: 'Roles must be unique' }),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type SetRolesInput = z.infer<typeof setRolesSchema>;
export type ListUsersQuery = z.output<typeof listUsersQuerySchema>;
