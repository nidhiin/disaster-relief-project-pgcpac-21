import jwt from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';
import { ERROR_CODES } from '@repo/shared';
import { AppError } from '../../src/errors';
import { createTokenService } from '../../src/modules/auth/token.service';
import { createTestConfig } from '../helpers/config';

const config = createTestConfig();
const tokens = createTokenService(config.jwt);

function codeOf(fn: () => unknown): string | undefined {
  try {
    fn();
  } catch (error) {
    return error instanceof AppError ? error.code : 'unknown';
  }
  return undefined;
}

describe('TokenService', () => {
  it('round-trips access token claims', () => {
    const token = tokens.signAccessToken({ sub: 'user-1', roles: ['ADMIN', 'CAMP_MANAGER'] });
    expect(tokens.verifyAccessToken(token)).toMatchObject({
      sub: 'user-1',
      roles: ['ADMIN', 'CAMP_MANAGER'],
    });
  });

  it('does not accept a refresh token as an access token (separate secrets)', () => {
    const refresh = tokens.signRefreshToken({ sub: 'user-1', fam: 'f' });
    expect(codeOf(() => tokens.verifyAccessToken(refresh))).toBe(ERROR_CODES.UNAUTHORIZED);
  });

  it('reports expired tokens with TOKEN_EXPIRED', () => {
    const expired = jwt.sign({ roles: ['CITIZEN'] }, config.jwt.accessSecret, {
      subject: 'u',
      issuer: config.jwt.issuer,
      audience: config.jwt.audience,
      expiresIn: -10,
    });
    expect(codeOf(() => tokens.verifyAccessToken(expired))).toBe(ERROR_CODES.TOKEN_EXPIRED);
  });

  it('rejects unsigned (alg: none) tokens', () => {
    const unsigned = jwt.sign({ roles: ['ADMIN'], sub: 'u' }, '', { algorithm: 'none' });
    expect(codeOf(() => tokens.verifyAccessToken(unsigned))).toBe(ERROR_CODES.UNAUTHORIZED);
  });

  it('rejects tokens with an unknown role', () => {
    const token = jwt.sign({ roles: ['ROOT'] }, config.jwt.accessSecret, {
      subject: 'u',
      issuer: config.jwt.issuer,
      audience: config.jwt.audience,
    });
    expect(codeOf(() => tokens.verifyAccessToken(token))).toBe(ERROR_CODES.UNAUTHORIZED);
  });
});
