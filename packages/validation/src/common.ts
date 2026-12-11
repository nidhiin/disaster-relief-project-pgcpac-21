import { PAGINATION, PASSWORD_RULES } from '@repo/shared';
import { z } from 'zod';

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: 'Enter a valid email address' }).max(254));

export const nameSchema = z
  .string()
  .trim()
  .min(2, { error: 'Name must be at least 2 characters' })
  .max(100, { error: 'Name must be at most 100 characters' });

export const passwordSchema = z
  .string()
  .min(PASSWORD_RULES.MIN_LENGTH, {
    error: `Password must be at least ${PASSWORD_RULES.MIN_LENGTH} characters`,
  })
  .max(PASSWORD_RULES.MAX_LENGTH, {
    error: `Password must be at most ${PASSWORD_RULES.MAX_LENGTH} characters`,
  })
  .regex(/[a-z]/, { error: 'Password must contain a lowercase letter' })
  .regex(/[A-Z]/, { error: 'Password must contain an uppercase letter' })
  .regex(/\d/, { error: 'Password must contain a number' });

export const idParamSchema = z.object({ id: z.string().min(1) });

/**
 * Pagination query (?page=1&pageSize=10). Query strings are always strings,
 * so values are coerced to numbers.
 */
export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(PAGINATION.DEFAULT_PAGE),
  pageSize: z.coerce
    .number()
    .int()
    .min(1)
    .max(PAGINATION.MAX_PAGE_SIZE)
    .default(PAGINATION.DEFAULT_PAGE_SIZE),
});

export type PaginationInput = z.input<typeof paginationSchema>;
export type PaginationQuery = z.output<typeof paginationSchema>;
