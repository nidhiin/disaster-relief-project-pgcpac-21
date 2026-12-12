import {
  AxiosError,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApiClient, onSessionChange } from '@/services/http';
import { tokenStore } from '@/services/token-store';

function respond(
  config: InternalAxiosRequestConfig,
  status: number,
  data: unknown,
): Promise<AxiosResponse> {
  const response: AxiosResponse = { status, statusText: '', headers: {}, config, data };
  if (status >= 400) {
    return Promise.reject(new AxiosError('fail', 'ERR_BAD_REQUEST', config, null, response));
  }
  return Promise.resolve(response);
}

const session = (token: string) => ({
  success: true,
  data: {
    accessToken: token,
    expiresIn: 900,
    user: {
      id: '1',
      name: 'U',
      email: 'u@example.com',
      roles: ['CITIZEN'],
      isActive: true,
      createdAt: '',
      updatedAt: '',
    },
  },
});

describe('API client token refresh', () => {
  beforeEach(() => {
    tokenStore.set('expired-token');
  });

  it('sends the bearer token and CSRF header', async () => {
    const adapter = vi.fn<AxiosAdapter>((config) => respond(config, 200, { ok: true }));
    const { client } = createApiClient({ baseURL: 'http://api.test', adapter });
    await client.get('/users/me');
    const headers = adapter.mock.calls[0]![0].headers;
    expect(headers.get('Authorization')).toBe('Bearer expired-token');
    expect(headers.get('x-requested-with')).toBe('XMLHttpRequest');
    expect(adapter.mock.calls[0]![0].withCredentials).toBe(true);
  });

  it('refreshes ONCE for concurrent 401s and retries every request', async () => {
    let refreshCalls = 0;
    const adapter: AxiosAdapter = async (config) => {
      if (config.url === '/auth/refresh') {
        refreshCalls++;
        await new Promise((r) => setTimeout(r, 10));
        return respond(config, 200, session('fresh-token'));
      }
      const auth = config.headers.get('Authorization');
      return auth === 'Bearer fresh-token'
        ? respond(config, 200, { url: config.url })
        : respond(config, 401, {
            success: false,
            error: { code: 'TOKEN_EXPIRED', message: 'expired' },
          });
    };
    const { client } = createApiClient({ baseURL: 'http://api.test', adapter });

    const results = await Promise.all([client.get('/a'), client.get('/b'), client.get('/c')]);
    expect(results.map((r) => (r.data as { url: string }).url)).toEqual(['/a', '/b', '/c']);
    expect(refreshCalls).toBe(1);
    expect(tokenStore.get()).toBe('fresh-token');
  });

  it('clears the session when the refresh fails', async () => {
    const listener = vi.fn();
    const unsubscribe = onSessionChange(listener);
    const adapter: AxiosAdapter = (config) =>
      respond(config, 401, { success: false, error: { code: 'UNAUTHORIZED', message: 'no' } });
    const { client } = createApiClient({ baseURL: 'http://api.test', adapter });

    await expect(client.get('/users/me')).rejects.toBeInstanceOf(AxiosError);
    expect(tokenStore.get()).toBeNull();
    expect(listener).toHaveBeenCalledWith(null);
    unsubscribe();
  });

  it('does not try to refresh for auth endpoints', async () => {
    const adapter = vi.fn<AxiosAdapter>((config) => respond(config, 401, {}));
    const { client } = createApiClient({ baseURL: 'http://api.test', adapter });
    await expect(client.post('/auth/login', {})).rejects.toBeInstanceOf(AxiosError);
    expect(adapter).toHaveBeenCalledTimes(1);
  });
});
