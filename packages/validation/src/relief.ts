import { CAMP_STATUSES, DISASTER_STATUSES, DISASTER_TYPES, SEVERITIES } from '@repo/shared';
import { z } from 'zod';
import { nameSchema, paginationSchema } from './common';

export const latitudeSchema = z
  .number()
  .min(-90, { error: 'Latitude must be between -90 and 90' })
  .max(90, { error: 'Latitude must be between -90 and 90' });

export const longitudeSchema = z
  .number()
  .min(-180, { error: 'Longitude must be between -180 and 180' })
  .max(180, { error: 'Longitude must be between -180 and 180' });

const text = (max: number) => z.string().trim().max(max);
const typeSchema = z.enum(DISASTER_TYPES);
const severitySchema = z.enum(SEVERITIES);
const idSchema = z.string().min(1);

/** For PATCH bodies: at least one field must be present. */
const hasAField = (data: object) => Object.values(data).some((value) => value !== undefined);
const atLeastOne = { error: 'Provide at least one field to update' };

// ───────────── Disasters ─────────────

const disasterFields = {
  name: text(150).min(2, { error: 'Name must be at least 2 characters' }),
  type: typeSchema,
  description: text(2000).optional(),
  severity: severitySchema.optional(),
  startDate: z.coerce.date(),
  endDate: z.coerce.date().optional(),
};

const endsAfterStart = (data: { startDate?: Date | undefined; endDate?: Date | undefined }) =>
  !data.startDate || !data.endDate || data.endDate >= data.startDate;
const endsAfterStartError = {
  error: 'End date cannot be before the start date',
  path: ['endDate'],
};

export const createDisasterSchema = z
  .strictObject(disasterFields)
  .refine(endsAfterStart, endsAfterStartError);

export const updateDisasterSchema = z
  .strictObject({
    ...disasterFields,
    name: disasterFields.name.optional(),
    type: typeSchema.optional(),
    startDate: z.coerce.date().optional(),
    status: z.enum(DISASTER_STATUSES).optional(),
  })
  .refine(hasAField, atLeastOne)
  .refine(endsAfterStart, endsAfterStartError);

export const listDisastersQuerySchema = paginationSchema.extend({
  search: z.string().trim().max(100).optional(),
  type: typeSchema.optional(),
  severity: severitySchema.optional(),
  status: z.enum(DISASTER_STATUSES).optional(),
});

// ───────────── Affected areas ─────────────

const areaFields = {
  name: text(150).min(2, { error: 'Name must be at least 2 characters' }),
  district: text(100).optional(),
  state: text(100).optional(),
  latitude: latitudeSchema,
  longitude: longitudeSchema,
  severity: severitySchema.optional(),
  affectedPopulation: z.number().int().min(0).optional(),
  radiusKm: z
    .number()
    .positive({ error: 'Radius must be more than 0' })
    .max(1000, { error: 'Radius can be at most 1000 km' })
    .optional(),
  description: text(2000).optional(),
};

export const createAreaSchema = z.strictObject(areaFields);

export const updateAreaSchema = z
  .strictObject({
    ...areaFields,
    name: areaFields.name.optional(),
    latitude: latitudeSchema.optional(),
    longitude: longitudeSchema.optional(),
  })
  .refine(hasAField, atLeastOne);

// ───────────── Relief camps ─────────────

const campFields = {
  areaId: idSchema,
  managerId: idSchema,
  name: nameSchema.max(150),
  address: text(500).min(3, { error: 'Enter the camp address' }),
  latitude: latitudeSchema,
  longitude: longitudeSchema,
  capacity: z.number().int().min(1, { error: 'Capacity must be at least 1' }),
  contactNumber: text(20).min(7, { error: 'Enter a valid contact number' }),
};

export const createCampSchema = z.strictObject(campFields);

export const updateCampSchema = z
  .strictObject({
    areaId: idSchema.optional(),
    managerId: idSchema.optional(),
    name: campFields.name.optional(),
    address: campFields.address.optional(),
    latitude: latitudeSchema.optional(),
    longitude: longitudeSchema.optional(),
    capacity: campFields.capacity.optional(),
    contactNumber: campFields.contactNumber.optional(),
    status: z.enum(CAMP_STATUSES).optional(),
  })
  .refine(hasAField, atLeastOne);

export const updateOccupancySchema = z.strictObject({
  currentOccupancy: z.number().int().min(0, { error: 'Occupancy cannot be negative' }),
});

export const listCampsQuerySchema = paginationSchema.extend({
  search: z.string().trim().max(100).optional(),
  status: z.enum(CAMP_STATUSES).optional(),
  areaId: idSchema.optional(),
  disasterId: idSchema.optional(),
});

export type CreateDisasterInput = z.output<typeof createDisasterSchema>;
export type UpdateDisasterInput = z.output<typeof updateDisasterSchema>;
export type ListDisastersQuery = z.output<typeof listDisastersQuerySchema>;
export type CreateAreaInput = z.output<typeof createAreaSchema>;
export type UpdateAreaInput = z.output<typeof updateAreaSchema>;
export type CreateCampInput = z.output<typeof createCampSchema>;
export type UpdateCampInput = z.output<typeof updateCampSchema>;
export type UpdateOccupancyInput = z.output<typeof updateOccupancySchema>;
export type ListCampsQuery = z.output<typeof listCampsQuerySchema>;
