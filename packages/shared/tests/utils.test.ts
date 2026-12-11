import { describe, expect, it } from 'vitest';
import { buildPaginationMeta, getInitials, isApiError, isRole, toSkipTake } from '../src';

describe('buildPaginationMeta', () => {
  it('computes page counts and navigation flags', () => {
    expect(buildPaginationMeta(2, 10, 35)).toEqual({
      page: 2,
      pageSize: 10,
      totalItems: 35,
      totalPages: 4,
      hasNextPage: true,
      hasPreviousPage: true,
    });
  });

  it('reports a single page when there are no items', () => {
    const meta = buildPaginationMeta(1, 10, 0);
    expect(meta.totalPages).toBe(1);
    expect(meta.hasNextPage).toBe(false);
    expect(meta.hasPreviousPage).toBe(false);
  });
});

describe('toSkipTake', () => {
  it('converts page numbers into offsets', () => {
    expect(toSkipTake(3, 20)).toEqual({ skip: 40, take: 20 });
  });
});

describe('isApiError', () => {
  it('recognises error envelopes only', () => {
    expect(isApiError({ success: false, error: { code: 'NOT_FOUND', message: 'x' } })).toBe(true);
    expect(isApiError({ success: true, data: {} })).toBe(false);
    expect(isApiError(null)).toBe(false);
  });
});

describe('roles', () => {
  it('validates role strings', () => {
    expect(isRole('ADMIN')).toBe(true);
    expect(isRole('SUPERUSER')).toBe(false);
  });
});

describe('getInitials', () => {
  it('returns up to two uppercase initials', () => {
    expect(getInitials('ada  lovelace byron')).toBe('AL');
  });
});
