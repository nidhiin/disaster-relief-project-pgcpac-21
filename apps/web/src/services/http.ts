import axios, {
  AxiosHeaders,
  type AxiosAdapter,
  type AxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from 'axios';
import {
  CSRF_HEADER,
  CSRF_HEADER_VALUE,
  type ApiSuccess,
  type AuthResponseDto,
} from '@repo/shared';
import { env } from '@/config/env';
import { tokenStore } from './token-store';

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean; skipAuthRefresh?: boolean };

declare module 'axios' {
  interface AxiosRequestConfig {
    /** Do not try to refresh the session when this request returns 401. */
    skipAuthRefresh?: boolean;
  }
}

/** Called when the session could not be refreshed (user must log in again). */
type SessionListener = (session: AuthResponseDto | null) => void;
const sessionListeners = new Set<SessionListener>();
export function onSessionChange(listener: SessionListener): () => void {
  sessionListeners.add(listener);
  return () => sessionListeners.delete(listener);
}

export interface ApiClientOptions {
  baseURL: string;
  /** Custom adapter, used by tests. */
  adapter?: AxiosAdapter;
}

/**
 * Creates the API client:
 * - sends the in-memory access token as `Authorization: Bearer`
 * - sends cookies (`withCredentials`) and the CSRF header
 * - on 401, refreshes the session ONCE and retries; concurrent 401s share the
 *   same refresh request, and tabs coordinate through the Web Locks API so two
 *   tabs never rotate the same refresh token at the same time.
 */
export function createApiClient({ baseURL, adapter }: ApiClientOptions) {
  const common = {
    baseURL,
    withCredentials: true,
    timeout: 15_000,
    headers: { [CSRF_HEADER]: CSRF_HEADER_VALUE },
    ...(adapter ? { adapter } : {}),
  };
  const client: AxiosInstance = axios.create(common);
  // Separate instance without interceptors, so refreshing can never loop.
  const refreshClient: AxiosInstance = axios.create(common);

  let refreshPromise: Promise<string | null> | null = null;

  async function performRefresh(): Promise<string | null> {
    try {
      const { data } = await refreshClient.post<ApiSuccess<AuthResponseDto>>('/auth/refresh');
      tokenStore.set(data.data.accessToken);
      sessionListeners.forEach((listener) => listener(data.data));
      return data.data.accessToken;
    } catch {
      tokenStore.clear();
      sessionListeners.forEach((listener) => listener(null));
      return null;
    }
  }

  /** Refreshes the access token. Safe to call from many places at once. */
  function refreshAccessToken(): Promise<string | null> {
    refreshPromise ??= (
      typeof navigator !== 'undefined' && 'locks' in navigator
        ? navigator.locks.request('auth-refresh', performRefresh)
        : performRefresh()
    ).finally(() => {
      refreshPromise = null;
    });
    return refreshPromise;
  }

  client.interceptors.request.use((config) => {
    const token = tokenStore.get();
    if (token) {
      config.headers = AxiosHeaders.from(config.headers);
      config.headers.set('Authorization', `Bearer ${token}`);
    }
    return config;
  });

  client.interceptors.response.use(undefined, async (error: AxiosError) => {
    const config = error.config as RetriableConfig | undefined;
    const isAuthEndpoint = config?.url?.startsWith('/auth/');
    if (
      error.response?.status !== 401 ||
      !config ||
      config._retry ||
      config.skipAuthRefresh ||
      isAuthEndpoint
    ) {
      throw error;
    }
    config._retry = true;
    const token = await refreshAccessToken();
    if (!token) throw error;
    config.headers.set('Authorization', `Bearer ${token}`);
    return client(config);
  });

  return { client, refreshAccessToken };
}

export const { client: http, refreshAccessToken } = createApiClient({
  baseURL: env.VITE_API_BASE_URL,
});
