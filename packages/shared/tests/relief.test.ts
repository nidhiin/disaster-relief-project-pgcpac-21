import { describe, expect, it } from 'vitest';
import {
  createAreaSchema,
  createCampSchema,
  createDisasterSchema,
  latitudeSchema,
  listCampsQuerySchema,
  updateDisasterSchema,
  updateOccupancySchema,
} from '../src/schemas';

describe('coordinates', () => {
  it('accepts 28.6 and rejects latitude 91', () => {
    expect(latitudeSchema.safeParse(28.6).success).toBe(true);
    expect(latitudeSchema.safeParse(91).success).toBe(false);
  });
});

describe('disaster schemas', () => {
  const base = { name: 'Kerala floods', type: 'FLOOD', startDate: '2026-08-01' };

  it('accepts a valid disaster and turns the date into a Date', () => {
    const result = createDisasterSchema.parse(base);
    expect(result.startDate).toBeInstanceOf(Date);
  });

  it('rejects an end date before the start date', () => {
    const result = createDisasterSchema.safeParse({ ...base, endDate: '2026-07-01' });
    expect(result.success).toBe(false);
  });

  it('rejects an empty update', () => {
    expect(updateDisasterSchema.safeParse({}).success).toBe(false);
  });
});

describe('camp schemas', () => {
  const camp = {
    areaId: 'a1',
    managerId: 'u1',
    name: 'Hall camp',
    address: '12 Main Road',
    latitude: 10.5,
    longitude: 76.2,
    capacity: 100,
    contactNumber: '9876543210',
  };

  it('accepts a valid camp and rejects capacity 0', () => {
    expect(createCampSchema.safeParse(camp).success).toBe(true);
    expect(createCampSchema.safeParse({ ...camp, capacity: 0 }).success).toBe(false);
  });

  it('rejects negative and fractional occupancy', () => {
    expect(updateOccupancySchema.safeParse({ currentOccupancy: -1 }).success).toBe(false);
    expect(updateOccupancySchema.safeParse({ currentOccupancy: 1.5 }).success).toBe(false);
    expect(updateOccupancySchema.safeParse({ currentOccupancy: 40 }).success).toBe(true);
  });

  it('applies pagination defaults to the camp list query', () => {
    expect(listCampsQuerySchema.parse({})).toMatchObject({ page: 1, pageSize: 10 });
  });
});

describe('area radius', () => {
  const area = { name: 'Riverside', latitude: 10.5, longitude: 76.2 };

  it.each([5, 0.5, 1000])('accepts a radius of %s km', (radiusKm) => {
    expect(createAreaSchema.safeParse({ ...area, radiusKm }).success).toBe(true);
  });

  it.each([0, -1, 1001])('rejects a radius of %s km', (radiusKm) => {
    expect(createAreaSchema.safeParse({ ...area, radiusKm }).success).toBe(false);
  });

  it('does not require a radius', () => {
    expect(createAreaSchema.safeParse(area).success).toBe(true);
  });
});
