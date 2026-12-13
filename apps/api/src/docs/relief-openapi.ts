import { CAMP_STATUSES, DISASTER_STATUSES, DISASTER_TYPES, SEVERITIES } from '@repo/shared';
import {
  createAreaSchema,
  createCampSchema,
  createDisasterSchema,
  updateAreaSchema,
  updateCampSchema,
  updateDisasterSchema,
  updateOccupancySchema,
  z,
} from '@repo/validation';
import { bearer, errorResponse, json, paginationParams, ref, success } from './openapi-helpers';

/** OpenAPI parts for disasters, affected areas and relief camps. */

// Request bodies come from the same Zod schemas the API validates with.
// `unrepresentable: 'any'` lets the date fields (which accept date strings) through.
const requestBody = (schema: z.ZodType) => ({
  required: true,
  content: json(
    z.toJSONSchema(schema, { io: 'input', target: 'openapi-3.0', unrepresentable: 'any' }),
  ),
});

const idParam = [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }];
const query = (name: string, values?: readonly string[]) => ({
  name,
  in: 'query',
  schema: values ? { type: 'string', enum: [...values] } : { type: 'string' },
});

const page = (item: string, description: string) => ({
  description,
  content: json(
    success(
      { type: 'array', items: ref(item) },
      { meta: { type: 'object', properties: { pagination: ref('PaginationMeta') } } },
    ),
  ),
});
const one = (item: string, description: string) => ({
  description,
  content: json(success(ref(item))),
});

const readErrors = {
  '401': errorResponse('Not authenticated'),
  '404': errorResponse('Not found'),
};
const writeErrors = {
  '400': errorResponse('Validation error'),
  '401': errorResponse('Not authenticated'),
  '403': errorResponse('Not an administrator'),
  '404': errorResponse('Not found'),
};

const dateTime = { type: 'string', format: 'date-time' };
const stringOrNull = { type: ['string', 'null'] };

export const reliefTags = [{ name: 'Disasters' }, { name: 'Camps' }];

export const reliefSchemas = {
  Disaster: {
    type: 'object',
    properties: {
      id: { type: 'string' },
      name: { type: 'string' },
      type: { type: 'string', enum: [...DISASTER_TYPES] },
      description: stringOrNull,
      severity: { type: ['string', 'null'], enum: [...SEVERITIES, null] },
      startDate: dateTime,
      endDate: { type: ['string', 'null'], format: 'date-time' },
      status: { type: 'string', enum: [...DISASTER_STATUSES] },
      createdById: { type: 'string' },
      createdAt: dateTime,
      updatedAt: dateTime,
    },
  },
  AffectedArea: {
    type: 'object',
    properties: {
      id: { type: 'string' },
      disasterId: { type: 'string' },
      name: { type: 'string' },
      district: stringOrNull,
      state: stringOrNull,
      latitude: { type: 'number' },
      longitude: { type: 'number' },
      severity: stringOrNull,
      affectedPopulation: { type: ['integer', 'null'] },
      radiusKm: { type: ['number', 'null'], description: 'Radius of the affected area in km' },
      description: stringOrNull,
      createdAt: dateTime,
      updatedAt: dateTime,
    },
  },
  DisasterDetail: {
    allOf: [
      ref('Disaster'),
      {
        type: 'object',
        properties: { areas: { type: 'array', items: ref('AffectedArea') } },
      },
    ],
  },
  Camp: {
    type: 'object',
    properties: {
      id: { type: 'string' },
      areaId: { type: 'string' },
      areaName: { type: 'string' },
      disasterId: { type: 'string' },
      disasterName: { type: 'string' },
      managerId: { type: 'string' },
      managerName: { type: 'string' },
      name: { type: 'string' },
      address: { type: 'string' },
      latitude: { type: 'number' },
      longitude: { type: 'number' },
      capacity: { type: 'integer' },
      currentOccupancy: { type: 'integer' },
      availablePlaces: { type: 'integer', description: 'capacity - currentOccupancy' },
      contactNumber: { type: 'string' },
      status: { type: 'string', enum: [...CAMP_STATUSES] },
      createdAt: dateTime,
      updatedAt: dateTime,
    },
  },
};

export const reliefPaths = {
  '/disasters': {
    get: {
      tags: ['Disasters'],
      summary: 'List disasters',
      security: bearer,
      parameters: [
        ...paginationParams,
        query('search'),
        query('type', DISASTER_TYPES),
        query('severity', SEVERITIES),
        query('status', DISASTER_STATUSES),
      ],
      responses: { '200': page('Disaster', 'Paginated disasters'), '401': readErrors['401'] },
    },
    post: {
      tags: ['Disasters'],
      summary: 'Register a disaster (ADMIN only)',
      security: bearer,
      requestBody: requestBody(createDisasterSchema),
      responses: { '201': one('Disaster', 'Registered disaster'), ...writeErrors },
    },
  },
  '/disasters/{id}': {
    get: {
      tags: ['Disasters'],
      summary: 'Get a disaster with its affected areas',
      security: bearer,
      parameters: idParam,
      responses: { '200': one('DisasterDetail', 'The disaster'), ...readErrors },
    },
    patch: {
      tags: ['Disasters'],
      summary: 'Update a disaster, including its status (ADMIN only)',
      description: 'Setting the status to CLOSED without an end date sets the end date to now.',
      security: bearer,
      parameters: idParam,
      requestBody: requestBody(updateDisasterSchema),
      responses: { '200': one('Disaster', 'Updated disaster'), ...writeErrors },
    },
  },
  '/disasters/{id}/areas': {
    get: {
      tags: ['Disasters'],
      summary: 'List the affected areas of a disaster',
      security: bearer,
      parameters: idParam,
      responses: {
        '200': {
          description: 'Affected areas',
          content: json(success({ type: 'array', items: ref('AffectedArea') })),
        },
        ...readErrors,
      },
    },
    post: {
      tags: ['Disasters'],
      summary: 'Add an affected area to a disaster (ADMIN only)',
      security: bearer,
      parameters: idParam,
      requestBody: requestBody(createAreaSchema),
      responses: { '201': one('AffectedArea', 'Created area'), ...writeErrors },
    },
  },
  '/affected-areas/{id}': {
    patch: {
      tags: ['Disasters'],
      summary: 'Update an affected area (ADMIN only)',
      security: bearer,
      parameters: idParam,
      requestBody: requestBody(updateAreaSchema),
      responses: { '200': one('AffectedArea', 'Updated area'), ...writeErrors },
    },
  },
  '/camps': {
    get: {
      tags: ['Camps'],
      summary: 'List relief camps',
      security: bearer,
      parameters: [
        ...paginationParams,
        query('search'),
        query('status', CAMP_STATUSES),
        query('areaId'),
        query('disasterId'),
      ],
      responses: { '200': page('Camp', 'Paginated camps'), '401': readErrors['401'] },
    },
    post: {
      tags: ['Camps'],
      summary: 'Register a relief camp and assign its manager (ADMIN only)',
      description: 'The manager must hold the CAMP_MANAGER role.',
      security: bearer,
      requestBody: requestBody(createCampSchema),
      responses: { '201': one('Camp', 'Registered camp'), ...writeErrors },
    },
  },
  '/camps/{id}': {
    get: {
      tags: ['Camps'],
      summary: 'Get a relief camp',
      security: bearer,
      parameters: idParam,
      responses: { '200': one('Camp', 'The camp'), ...readErrors },
    },
    patch: {
      tags: ['Camps'],
      summary: 'Update a camp, change its manager or deactivate it (ADMIN only)',
      description: 'Capacity cannot be set below the current occupancy.',
      security: bearer,
      parameters: idParam,
      requestBody: requestBody(updateCampSchema),
      responses: { '200': one('Camp', 'Updated camp'), ...writeErrors },
    },
  },
  '/camps/{id}/occupancy': {
    patch: {
      tags: ['Camps'],
      summary: 'Update the current occupancy (ADMIN or the manager of this camp)',
      description: 'The value must be between 0 and the capacity.',
      security: bearer,
      parameters: idParam,
      requestBody: requestBody(updateOccupancySchema),
      responses: {
        '200': one('Camp', 'Updated camp'),
        '400': errorResponse('Occupancy is negative or above the capacity'),
        '401': errorResponse('Not authenticated'),
        '403': errorResponse('Not an admin or the manager of this camp'),
        '404': errorResponse('Camp not found'),
      },
    },
  },
};
