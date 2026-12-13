import { PAGINATION } from '@repo/shared';

/** Small building blocks shared by the OpenAPI documents. */
export const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
export const json = (schema: object) => ({ 'application/json': { schema } });
export const success = (data: object, extra: Record<string, object> = {}) => ({
  type: 'object',
  required: ['success', 'data'],
  properties: { success: { type: 'boolean', const: true }, data, ...extra },
});
export const errorResponse = (description: string) => ({
  description,
  content: json(ref('ApiError')),
});
export const paginationParams = [
  {
    name: 'page',
    in: 'query',
    schema: { type: 'integer', minimum: 1, default: PAGINATION.DEFAULT_PAGE },
  },
  {
    name: 'pageSize',
    in: 'query',
    schema: {
      type: 'integer',
      minimum: 1,
      maximum: PAGINATION.MAX_PAGE_SIZE,
      default: PAGINATION.DEFAULT_PAGE_SIZE,
    },
  },
];
export const bearer = [{ bearerAuth: [] }];
