import { io, type Socket } from 'socket.io-client';
import { SOCKET_ERRORS, type ClientToServerEvents, type ServerToClientEvents } from '@repo/shared';
import { env } from '@/config/env';
import { refreshAccessToken } from './http';
import { tokenStore } from './token-store';

export type AppSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

/**
 * Creates a typed Socket.IO client.
 * - `auth` is a callback, so every (re)connection uses the CURRENT access token.
 * - When the token is expired/rejected, it refreshes the session and reconnects.
 */
export function createSocket(getName: () => string): AppSocket {
  const socket: AppSocket = io(env.VITE_SOCKET_URL, {
    autoConnect: false,
    withCredentials: true,
    auth: (cb) => cb({ token: tokenStore.get(), name: getName() }),
    reconnectionDelay: 1000,
    reconnectionDelayMax: 10_000,
  });

  let refreshing = false;
  async function refreshAndReconnect() {
    if (refreshing) return;
    refreshing = true;
    try {
      const token = await refreshAccessToken();
      if (token) socket.connect();
    } finally {
      refreshing = false;
    }
  }

  socket.on('connect_error', (error) => {
    // Middleware errors are not retried automatically by Socket.IO.
    if (
      error.message === SOCKET_ERRORS.TOKEN_EXPIRED ||
      error.message === SOCKET_ERRORS.UNAUTHORIZED
    ) {
      void refreshAndReconnect();
    }
  });
  socket.on('auth:expired', () => {
    void refreshAndReconnect();
  });

  return socket;
}
