import type { Response } from 'express';
import type { ApiPaginated, ApiSuccess, PaginationMeta } from '@repo/shared';

/** Sends `{ success: true, data }`. */
export function sendSuccess<T>(res: Response, data: T, status = 200): Response<ApiSuccess<T>> {
  return res.status(status).json({ success: true, data } satisfies ApiSuccess<T>);
}

/** Sends `{ success: true, data: items, meta: { pagination } }`. */
export function sendPaginated<T>(
  res: Response,
  items: T[],
  pagination: PaginationMeta,
): Response<ApiPaginated<T>> {
  return res
    .status(200)
    .json({ success: true, data: items, meta: { pagination } } satisfies ApiPaginated<T>);
}

export function sendNoContent(res: Response): Response {
  return res.status(204).end();
}
