import type { RequestHandler } from 'express';
import type { TokenService } from '../modules/auth/token.service';
import { UnauthorizedError } from '../errors';

/**
 * Requires a valid `Authorization: Bearer <access token>` header and sets
 * `req.auth = { userId, roles }`. Stateless: no database lookup.
 */
export function authenticate(tokens: TokenService): RequestHandler {
  return (req, _res, next) => {
    const header = req.get('authorization');
    const [scheme, token] = header?.split(' ') ?? [];
    if (scheme?.toLowerCase() !== 'bearer' || !token) {
      next(new UnauthorizedError('Missing or malformed Authorization header'));
      return;
    }
    const claims = tokens.verifyAccessToken(token);
    req.auth = { userId: claims.sub, roles: claims.roles };
    next();
  };
}
