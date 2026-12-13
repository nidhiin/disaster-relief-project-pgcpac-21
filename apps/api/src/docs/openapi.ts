import { ALL_ROLES, API_PREFIX, PAGINATION } from '@repo/shared';
import { loginSchema, registerSchema, updateProfileSchema, z } from '@repo/validation';

/**
 * OpenAPI 3.1 document. Request body schemas are generated from the SAME Zod
 * schemas used for validation, so the docs cannot drift from the code.
 */
const jsonSchema = (schema: z.ZodType) =>
  z.toJSONSchema(schema, { io: 'input', target: 'openapi-3.0' });

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const json = (schema: object) => ({ 'application/json': { schema } });
const success = (data: object, extra: Record<string, object> = {}) => ({
  type: 'object',
  required: ['success', 'data'],
  properties: { success: { type: 'boolean', const: true }, data, ...extra },
});
const errorResponse = (description: string) => ({ description, content: json(ref('ApiError')) });
const paginationParams = [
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
const csrfHeader = {
  name: 'X-Requested-With',
  in: 'header',
  required: true,
  description: 'CSRF protection: must be `XMLHttpRequest`.',
  schema: { type: 'string', enum: ['XMLHttpRequest'] },
};
const bearer = [{ bearerAuth: [] }];
const authResponses = (status: string, description: string) => ({
  [status]: {
    description: `${description}. Sets the HttpOnly \`refresh_token\` cookie.`,
    content: json(success(ref('AuthResponse'))),
  },
});

export function createOpenApiDocument(serverUrl: string) {
  return {
    openapi: '3.1.0',
    info: {
      title: 'Full-Stack Template API',
      version: '1.0.0',
      description:
        'Generic REST API. Authenticate with `POST /auth/login`, then click **Authorize** and paste the `accessToken`.',
    },
    servers: [{ url: `${serverUrl}${API_PREFIX}` }],
    tags: [{ name: 'Health' }, { name: 'Auth' }, { name: 'Users' }, { name: 'Examples' }],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
        refreshCookie: { type: 'apiKey', in: 'cookie', name: 'refresh_token' },
      },
      schemas: {
        LoginRequest: jsonSchema(loginSchema),
        RegisterRequest: jsonSchema(registerSchema),
        UpdateProfileRequest: jsonSchema(updateProfileSchema),
        User: {
          type: 'object',
          required: ['id', 'name', 'email', 'roles', 'isActive', 'createdAt', 'updatedAt'],
          properties: {
            id: { type: 'string' },
            name: { type: 'string' },
            email: { type: 'string', format: 'email' },
            roles: {
              type: 'array',
              items: { type: 'string', enum: [...ALL_ROLES] },
            },
            isActive: { type: 'boolean' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        AuthResponse: {
          type: 'object',
          required: ['user', 'accessToken', 'expiresIn'],
          properties: {
            user: ref('User'),
            accessToken: { type: 'string' },
            expiresIn: { type: 'integer', description: 'Access token lifetime in seconds' },
          },
        },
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
      '/auth/register': {
        post: {
          tags: ['Auth'],
          summary: 'Create a USER account and start a session',
          requestBody: { required: true, content: json(ref('RegisterRequest')) },
          responses: {
            ...authResponses('201', 'Account created'),
            '400': errorResponse('Validation error'),
            '409': errorResponse('Email already registered'),
            '429': errorResponse('Rate limited'),
          },
        },
      },
      '/auth/login': {
        post: {
          tags: ['Auth'],
          summary: 'Log in with email and password',
          requestBody: { required: true, content: json(ref('LoginRequest')) },
          responses: {
            ...authResponses('200', 'Logged in'),
            '401': errorResponse('Invalid credentials'),
            '403': errorResponse('Account disabled'),
            '429': errorResponse('Rate limited'),
          },
        },
      },
      '/auth/refresh': {
        post: {
          tags: ['Auth'],
          summary: 'Rotate the refresh token and get a new access token',
          security: [{ refreshCookie: [] }],
          parameters: [csrfHeader],
          responses: {
            ...authResponses('200', 'New tokens issued'),
            '401': errorResponse('Missing, invalid, expired or reused refresh token'),
            '403': errorResponse('CSRF check failed or account disabled'),
          },
        },
      },
      '/auth/logout': {
        post: {
          tags: ['Auth'],
          summary: 'Revoke the current session and clear the cookie',
          security: [{ refreshCookie: [] }],
          parameters: [csrfHeader],
          responses: {
            '204': { description: 'Logged out' },
            '403': errorResponse('CSRF check failed'),
          },
        },
      },
      '/users/me': {
        get: {
          tags: ['Users'],
          summary: 'Get the current user',
          security: bearer,
          responses: {
            '200': { description: 'Current user', content: json(success(ref('User'))) },
            '401': errorResponse('Not authenticated'),
          },
        },
        patch: {
          tags: ['Users'],
          summary: 'Update the current user',
          security: bearer,
          requestBody: { required: true, content: json(ref('UpdateProfileRequest')) },
          responses: {
            '200': { description: 'Updated user', content: json(success(ref('User'))) },
            '400': errorResponse('Validation error'),
            '401': errorResponse('Not authenticated'),
            '409': errorResponse('Email already in use'),
          },
        },
      },
      '/users': {
        get: {
          tags: ['Users'],
          summary: 'List users (ADMIN only)',
          security: bearer,
          parameters: [
            ...paginationParams,
            { name: 'search', in: 'query', schema: { type: 'string' } },
            {
              name: 'role',
              in: 'query',
              schema: { type: 'string', enum: [...ALL_ROLES] },
            },
          ],
          responses: {
            '200': {
              description: 'Paginated users',
              content: json(
                success(
                  { type: 'array', items: ref('User') },
                  {
                    meta: { type: 'object', properties: { pagination: ref('PaginationMeta') } },
                  },
                ),
              ),
            },
            '401': errorResponse('Not authenticated'),
            '403': errorResponse('Not an administrator'),
          },
        },
      },
      '/users/{id}/roles': {
        put: {
          tags: ['Users'],
          summary: 'Replace the roles of a user (ADMIN only)',
          description:
            "The new roles reach the user's access token the next time it is refreshed. An admin cannot remove their own ADMIN role.",
          security: bearer,
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: {
            required: true,
            content: json({
              type: 'object',
              required: ['roles'],
              properties: {
                roles: {
                  type: 'array',
                  minItems: 1,
                  uniqueItems: true,
                  items: {
                    type: 'string',
                    enum: [...ALL_ROLES],
                  },
                },
              },
            }),
          },
          responses: {
            '200': { description: 'Updated user', content: json(success(ref('User'))) },
            '400': errorResponse('Validation error'),
            '401': errorResponse('Not authenticated'),
            '403': errorResponse('Not an administrator'),
            '404': errorResponse('User not found'),
            '409': errorResponse('Cannot remove your own admin role'),
          },
        },
      },
      '/examples': {
        get: {
          tags: ['Examples'],
          summary: 'List fictional demo items',
          security: bearer,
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
            '401': errorResponse('Not authenticated'),
          },
        },
      },
    },
  };
}
