import { API_PREFIX } from '@repo/shared';
import { json, paginationParams, ref, success } from './openapi-helpers';

/** OpenAPI 3.1 document. */
export function createOpenApiDocument(serverUrl: string) {
  return {
    openapi: '3.1.0',
    info: {
      title: 'Full-Stack Template API',
      version: '1.0.0',
      description: 'Generic REST API.',
    },
    servers: [{ url: `${serverUrl}${API_PREFIX}` }],
    components: {
      schemas: {
        ExampleItem: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            title: { type: 'string' },
            category: { type: 'string', enum: ['alpha', 'beta', 'gamma'] },
            value: { type: 'number' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        PaginationMeta: {
          type: 'object',
          properties: {
            page: { type: 'integer' },
            pageSize: { type: 'integer' },
            totalItems: { type: 'integer' },
            totalPages: { type: 'integer' },
            hasNextPage: { type: 'boolean' },
            hasPreviousPage: { type: 'boolean' },
          },
        },
        ApiError: {
          type: 'object',
          required: ['success', 'error'],
          properties: {
            success: { type: 'boolean', const: false },
            error: {
              type: 'object',
              required: ['code', 'message'],
              properties: {
                code: { type: 'string' },
                message: { type: 'string' },
                details: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: { path: { type: 'string' }, message: { type: 'string' } },
                  },
                },
                requestId: { type: 'string' },
              },
            },
          },
        },
      },
    },
    paths: {
      '/health': {
        get: {
          tags: ['Health'],
          summary: 'Liveness probe',
          responses: { '200': { description: 'The process is running' } },
        },
      },
      '/ready': {
        get: {
          tags: ['Health'],
          summary: 'Readiness probe (checks the database)',
          responses: { '200': { description: 'Ready' }, '503': { description: 'Not ready' } },
        },
      },
      '/examples': {
        get: {
          tags: ['Examples'],
          summary: 'List fictional demo items',
          parameters: [
            ...paginationParams,
            {
              name: 'category',
              in: 'query',
              schema: { type: 'string', enum: ['alpha', 'beta', 'gamma'] },
            },
          ],
          responses: {
            '200': {
              description: 'Paginated demo items',
              content: json(
                success(
                  { type: 'array', items: ref('ExampleItem') },
                  {
                    meta: { type: 'object', properties: { pagination: ref('PaginationMeta') } },
                  },
                ),
              ),
            },
          },
        },
      },
    },
  };
}
