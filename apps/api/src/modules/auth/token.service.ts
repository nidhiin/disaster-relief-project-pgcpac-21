import jwt from 'jsonwebtoken';
import { ERROR_CODES, isRole, type AccessTokenClaims } from '@repo/shared';
import type { AppConfig } from '../../config/env';
import { UnauthorizedError } from '../../errors';
import { randomToken } from '../../utils/crypto';

const ALGORITHM = 'HS256';

export interface RefreshTokenClaims {
  sub: string;
  /** Session family id (all rotations of one login share it). */
  fam: string;
}

export interface VerifiedAccessToken extends AccessTokenClaims {
  /** Expiry as a UNIX timestamp in seconds. */
  exp: number;
}

export interface TokenService {
  signAccessToken(claims: AccessTokenClaims): string;
  verifyAccessToken(token: string): VerifiedAccessToken;
  signRefreshToken(claims: RefreshTokenClaims): string;
  verifyRefreshToken(token: string): RefreshTokenClaims;
  readonly accessTtl: number;
  readonly refreshTtl: number;
}

/**
 * Creates and verifies JWTs. The algorithm, issuer and audience are pinned so
 * tokens signed for another purpose (or with `alg: none`) are rejected.
 * Access and refresh tokens use DIFFERENT secrets.
 */
export function createTokenService(config: AppConfig['jwt']): TokenService {
  const common = { issuer: config.issuer, audience: config.audience };

  function verify(token: string, secret: string): jwt.JwtPayload {
    try {
      const payload = jwt.verify(token, secret, { ...common, algorithms: [ALGORITHM] });
      if (typeof payload === 'string') throw new UnauthorizedError('Invalid token');
      return payload;
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        throw new UnauthorizedError('Token expired', ERROR_CODES.TOKEN_EXPIRED);
      }
      throw new UnauthorizedError('Invalid token');
    }
  }

  return {
    accessTtl: config.accessTtl,
    refreshTtl: config.refreshTtl,

    signAccessToken({ sub, roles }) {
      return jwt.sign({ roles }, config.accessSecret, {
        ...common,
        algorithm: ALGORITHM,
        subject: sub,
        expiresIn: config.accessTtl,
      });
    },

    verifyAccessToken(token) {
      const payload = verify(token, config.accessSecret);
      const roles: unknown = payload['roles'];
      if (
        !payload.sub ||
        !Array.isArray(roles) ||
        !roles.every(isRole) ||
        typeof payload.exp !== 'number'
      ) {
        throw new UnauthorizedError('Invalid token');
      }
      return { sub: payload.sub, roles, exp: payload.exp };
    },

    signRefreshToken({ sub, fam }) {
      return jwt.sign({ fam }, config.refreshSecret, {
        ...common,
        algorithm: ALGORITHM,
        subject: sub,
        expiresIn: config.refreshTtl,
        // Random id makes every refresh token (and therefore its hash) unique.
        jwtid: randomToken(16),
      });
    },

    verifyRefreshToken(token) {
      const payload = verify(token, config.refreshSecret);
      if (!payload.sub || typeof payload['fam'] !== 'string') {
        throw new UnauthorizedError('Invalid token');
      }
      return { sub: payload.sub, fam: payload['fam'] };
    },
  };
}
