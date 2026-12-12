import { ERROR_CODES, SOCKET_ERRORS } from '@repo/shared';
import { AppError } from '../errors';
import type { TokenService } from '../modules/auth/token.service';
import type { AppSocket } from './types';

/** Maximum setTimeout delay (~24.8 days). */
const MAX_TIMEOUT_MS = 2_147_483_647;

/**
 * Socket.IO handshake authentication. The client sends its access token in
 * `io(url, { auth: { token } })`. Invalid → `connect_error` with message
 * "unauthorized"; expired → "token_expired" (the client refreshes and retries).
 *
 * When the token expires DURING the connection, the server emits
 * `auth:expired` and disconnects the socket.
 */
export function socketAuth(tokens: TokenService) {
  return (socket: AppSocket, next: (error?: Error) => void) => {
    const auth = socket.handshake.auth as Record<string, unknown>;
    const token = typeof auth['token'] === 'string' ? auth['token'] : undefined;
    if (!token) {
      next(new Error(SOCKET_ERRORS.UNAUTHORIZED));
      return;
    }
    try {
      const claims = tokens.verifyAccessToken(token);
      socket.data.userId = claims.sub;
      socket.data.roles = claims.roles;
      socket.data.name =
        typeof auth['name'] === 'string' ? auth['name'].slice(0, 100) : 'Anonymous';

      const msUntilExpiry = Math.min(claims.exp * 1000 - Date.now(), MAX_TIMEOUT_MS);
      const timer = setTimeout(() => {
        socket.emit('auth:expired');
        socket.disconnect(true);
      }, msUntilExpiry);
      socket.on('disconnect', () => clearTimeout(timer));
      next();
    } catch (error) {
      const expired = error instanceof AppError && error.code === ERROR_CODES.TOKEN_EXPIRED;
      next(new Error(expired ? SOCKET_ERRORS.TOKEN_EXPIRED : SOCKET_ERRORS.UNAUTHORIZED));
    }
  };
}
