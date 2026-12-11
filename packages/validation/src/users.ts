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

export const listUsersQuerySchema = paginationSchema.extend({
  search: z.string().trim().max(100).optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ListUsersQuery = z.output<typeof listUsersQuerySchema>;
