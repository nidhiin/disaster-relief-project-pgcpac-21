import { PAGINATION } from '../constants';
import { z } from 'zod';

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
