import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it } from 'vitest';
import { parseEnv } from '@/config/env';
import { getErrorMessage, normalizeError } from '@/utils/api-error';

describe('normalizeError', () => {
  const config = { headers: new AxiosHeaders() };

  it('reads the API error envelope', () => {
    const error = new AxiosError('x', 'ERR', config, null, {
      status: 403,
      statusText: '',
      headers: {},
      config,
      data: { success: false, error: { code: 'FORBIDDEN', message: 'Nope', requestId: 'r1' } },
    });
    expect(normalizeError(error)).toEqual({
      message: 'Nope',
      status: 403,
      code: 'FORBIDDEN',
      details: undefined,
      requestId: 'r1',
    });
  });

  it('explains network failures', () => {
    expect(getErrorMessage(new AxiosError('Network Error', 'ERR_NETWORK', config))).toMatch(
      /cannot reach the server/i,
    );
  });

  it('handles plain errors and unknown values', () => {
    expect(getErrorMessage(new Error('boom'))).toBe('boom');
    expect(getErrorMessage(42)).toBe('Something went wrong');
  });
});

describe('parseEnv', () => {
  it('accepts valid URLs', () => {
    expect(
      parseEnv({
        VITE_API_BASE_URL: 'http://localhost:3000/api/v1',
        VITE_SOCKET_URL: 'http://localhost:3000',
      }).ok,
    ).toBe(true);
  });

  it('lists every invalid variable', () => {
    const result = parseEnv({ VITE_API_BASE_URL: 'not a url' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues).toHaveLength(2);
  });
});
