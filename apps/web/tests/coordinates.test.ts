import { describe, expect, it } from 'vitest';
import { formatCoordinate, parseCoordinates } from '@/utils/coordinates';

describe('parseCoordinates', () => {
  it('returns [lat, lng] for valid text', () => {
    expect(parseCoordinates('10.5', '76.2')).toEqual([10.5, 76.2]);
  });

  it.each([
    ['', '76.2'],
    ['10.5', ''],
    ['abc', '76.2'],
    ['91', '76.2'],
    ['10.5', '200'],
  ])('returns null for %j, %j', (lat, lng) => {
    expect(parseCoordinates(lat, lng)).toBeNull();
  });
});

describe('formatCoordinate', () => {
  it('rounds to 6 decimals and drops trailing zeros', () => {
    expect(formatCoordinate(10.123456789)).toBe('10.123457');
    expect(formatCoordinate(10.5)).toBe('10.5');
  });
});
