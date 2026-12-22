import { randomUUID } from 'node:crypto';
import {
  ERROR_CODES,
  ROLES,
  type AuthResponseDto,
  type LoginInput,
  type RegisterInput,
} from '@repo/shared';
import { ConflictError, ForbiddenError, UnauthorizedError } from '../../errors';
import { sha256 } from '../../utils/crypto';
import type { PasswordHasher } from '../../utils/password';
import type { UserRecord, UserRepository } from '../users/users.repository';
import { toUserDto } from '../users/users.service';
import type { SessionContext, SessionRepository } from './session.repository';
import type { TokenService } from './token.service';

/** What the service returns: the public DTO plus the refresh token for the cookie. */
export interface AuthResult extends AuthResponseDto {
  refreshToken: string;
}

/**
 * A rotated refresh token presented again within this window is treated as a
 * benign race (e.g. two tabs refreshing at once) instead of token theft.
 */
export const REUSE_GRACE_MS = 10_000;

export interface AuthService {
  register(input: RegisterInput, ctx?: SessionContext): Promise<AuthResult>;
  login(input: LoginInput, ctx?: SessionContext): Promise<AuthResult>;
  refresh(refreshToken: string | undefined, ctx?: SessionContext): Promise<AuthResult>;
  logout(refreshToken: string | undefined): Promise<void>;
}

export interface AuthServiceDeps {
  users: UserRepository;
  sessions: SessionRepository;
  tokens: TokenService;
  passwords: PasswordHasher;
  now?: () => Date;
}

export function createAuthService(deps: AuthServiceDeps): AuthService {
  const { users, sessions, tokens, passwords } = deps;
  const now = deps.now ?? (() => new Date());

  // Hash compared against when the email does not exist, so response time
  // does not reveal whether an account exists (user enumeration).
  let dummyHash: Promise<string> | undefined;
  const getDummyHash = () => (dummyHash ??= passwords.hash('timing-equaliser-password'));

  function invalidRefresh(): UnauthorizedError {
    return new UnauthorizedError('Invalid or expired session');
  }

  /** Creates access + refresh tokens and persists the hashed refresh token. */
  async function issueTokens(
    user: UserRecord,
    familyId: string,
    ctx: SessionContext,
    rotateFrom?: string,
  ): Promise<AuthResult> {
    const refreshToken = tokens.signRefreshToken({ sub: user.id, fam: familyId });
    const sessionData = {
      userId: user.id,
      tokenHash: sha256(refreshToken),
      familyId,
      expiresAt: new Date(now().getTime() + tokens.refreshTtl * 1000),
      userAgent: ctx.userAgent,
      ipAddress: ctx.ipAddress,
    };

    if (rotateFrom) {
      const rotated = await sessions.rotate(rotateFrom, sessionData);
      if (!rotated) throw invalidRefresh();
    } else {
      await sessions.create(sessionData);
    }

    return {
      user: toUserDto(user),
      accessToken: tokens.signAccessToken({ sub: user.id, roles: user.roles }),
      expiresIn: tokens.accessTtl,
      refreshToken,
    };
  }

  return {
    async register(input, ctx = {}) {
      const existing = await users.findByEmail(input.email);
      if (existing) throw emailTakenError('An account with this email already exists');

      const user = await users.create({
        name: input.name,
        email: input.email,
        passwordHash: await passwords.hash(input.password),
        // Public registration ALWAYS creates a citizen. Other roles are granted by an admin.
        roles: [ROLES.CITIZEN],
      });
      return issueTokens(user, randomUUID(), ctx);
    },

    async login(input, ctx = {}) {
      const user = await users.findByEmail(input.email);
      const valid = await passwords.verify(
        input.password,
        user?.passwordHash ?? (await getDummyHash()),
      );
      if (!user || !valid) {
        throw new UnauthorizedError('Invalid email or password', ERROR_CODES.INVALID_CREDENTIALS);
      }
      // Checked only after the password is verified so disabled status is not leaked.
      if (!user.isActive) {
        throw new ForbiddenError('Account is disabled', ERROR_CODES.ACCOUNT_DISABLED);
      }
      return issueTokens(user, randomUUID(), ctx);
    },

    async refresh(refreshToken, ctx = {}) {
      if (!refreshToken) throw invalidRefresh();

      // 1. Signature, issuer, audience and expiry.
      let claims;
      try {
        claims = tokens.verifyRefreshToken(refreshToken);
      } catch {
        throw invalidRefresh();
      }

      // 2. Must match a stored session.
      const session = await sessions.findByTokenHash(sha256(refreshToken));
      if (!session || session.userId !== claims.sub || session.familyId !== claims.fam) {
        throw invalidRefresh();
      }

      // 3. Reuse detection: a revoked/rotated token is being replayed.
      if (session.revokedAt) {
        const benignRace =
          session.revokeReason === 'rotated' &&
          now().getTime() - session.revokedAt.getTime() < REUSE_GRACE_MS;
        if (!benignRace) await sessions.revokeFamily(session.familyId, 'reuse_detected');
        throw invalidRefresh();
      }

      if (session.expiresAt.getTime() <= now().getTime()) throw invalidRefresh();

      // 4. The user must still exist and be active.
      const user = await users.findById(session.userId);
      if (!user) throw invalidRefresh();
      if (!user.isActive) {
        await sessions.revokeAllForUser(user.id, 'account_disabled');
        throw new ForbiddenError('Account is disabled', ERROR_CODES.ACCOUNT_DISABLED);
      }

      // 5. Rotate: old token becomes invalid, new token joins the same family.
      return issueTokens(user, session.familyId, ctx, session.id);
    },

    async logout(refreshToken) {
      if (!refreshToken) return;
      const session = await sessions.findByTokenHash(sha256(refreshToken));
      if (session) await sessions.revoke(session.id, 'logout');
    },
  };
}

function emailTakenError(message: string) {
  return new ConflictError(message, [{ path: 'email', message }]);
}
