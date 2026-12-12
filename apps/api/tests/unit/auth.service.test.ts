import { beforeEach, describe, expect, it } from 'vitest';
import { ERROR_CODES, ROLES } from '@repo/shared';
import { AppError } from '../../src/errors';
import {
  createAuthService,
  REUSE_GRACE_MS,
  type AuthService,
} from '../../src/modules/auth/auth.service';
import { createTokenService } from '../../src/modules/auth/token.service';
import { sha256 } from '../../src/utils/crypto';
import { createPasswordHasher } from '../../src/utils/password';
import { createTestConfig } from '../helpers/config';
import {
  createInMemorySessionRepository,
  createInMemoryUserRepository,
} from '../helpers/in-memory-repositories';

const input = { name: 'Test User', email: 'test@example.com', password: 'Passw0rdOk' };

describe('AuthService', () => {
  let service: AuthService;
  let users: ReturnType<typeof createInMemoryUserRepository>;
  let sessions: ReturnType<typeof createInMemorySessionRepository>;
  let clock: Date;

  beforeEach(() => {
    const config = createTestConfig();
    users = createInMemoryUserRepository();
    sessions = createInMemorySessionRepository();
    clock = new Date();
    service = createAuthService({
      users: users.repo,
      sessions: sessions.repo,
      tokens: createTokenService(config.jwt),
      passwords: createPasswordHasher(4),
      now: () => clock,
    });
  });

  async function expectAppError(promise: Promise<unknown>, status: number, code?: string) {
    const error = await promise.then(
      () => undefined,
      (e: unknown) => e,
    );
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).statusCode).toBe(status);
    if (code) expect((error as AppError).code).toBe(code);
  }

  describe('register', () => {
    it('creates a USER, hashes the password and stores only a token hash', async () => {
      const result = await service.register(input);
      expect(result.user.roles).toEqual([ROLES.CITIZEN]);
      expect(result.user).not.toHaveProperty('passwordHash');

      const stored = [...users.users.values()][0]!;
      expect(stored.passwordHash).not.toBe(input.password);
      expect(stored.passwordHash).toMatch(/^\$2[aby]\$/);

      const session = [...sessions.sessions.values()][0]!;
      expect(session.tokenHash).toBe(sha256(result.refreshToken));
      expect(session.tokenHash).not.toBe(result.refreshToken);
    });

    it('rejects duplicate emails with 409', async () => {
      await service.register(input);
      await expectAppError(service.register(input), 409);
    });
  });

  describe('login', () => {
    beforeEach(async () => {
      await service.register(input);
    });

    it('returns tokens for valid credentials', async () => {
      const result = await service.login({ email: input.email, password: input.password });
      expect(result.accessToken).toBeTruthy();
      expect(result.expiresIn).toBe(15 * 60);
    });

    it('rejects a wrong password and an unknown email with the same error', async () => {
      await expectAppError(
        service.login({ email: input.email, password: 'wrong' }),
        401,
        ERROR_CODES.INVALID_CREDENTIALS,
      );
      await expectAppError(
        service.login({ email: 'nobody@example.com', password: 'wrong' }),
        401,
        ERROR_CODES.INVALID_CREDENTIALS,
      );
    });

    it('rejects inactive accounts', async () => {
      const user = [...users.users.values()][0]!;
      user.isActive = false;
      await expectAppError(service.login(input), 403, ERROR_CODES.ACCOUNT_DISABLED);
    });
  });

  describe('refresh', () => {
    it('rotates the refresh token and invalidates the old one', async () => {
      const first = await service.register(input);
      const second = await service.refresh(first.refreshToken);
      expect(second.refreshToken).not.toBe(first.refreshToken);

      const old = await sessions.repo.findByTokenHash(sha256(first.refreshToken));
      expect(old?.revokeReason).toBe('rotated');
      expect(old?.replacedById).toBeTruthy();
    });

    it('detects reuse of a rotated token and revokes the whole family', async () => {
      const first = await service.register(input);
      const second = await service.refresh(first.refreshToken);

      // Well past the grace window. Revocation timestamps come from the wall clock,
      // so advance from Date.now() rather than the injected clock.
      clock = new Date(Date.now() + REUSE_GRACE_MS + 60_000);
      await expectAppError(service.refresh(first.refreshToken), 401);

      // The legitimate new token is now revoked too.
      const current = await sessions.repo.findByTokenHash(sha256(second.refreshToken));
      expect(current?.revokeReason).toBe('reuse_detected');
      await expectAppError(service.refresh(second.refreshToken), 401);
    });

    it('treats reuse inside the grace window as a benign race (no family revocation)', async () => {
      const first = await service.register(input);
      const second = await service.refresh(first.refreshToken);
      await expectAppError(service.refresh(first.refreshToken), 401);
      await expect(service.refresh(second.refreshToken)).resolves.toBeTruthy();
    });

    it('rejects missing, malformed and logged-out tokens', async () => {
      await expectAppError(service.refresh(undefined), 401);
      await expectAppError(service.refresh('not-a-jwt'), 401);
      const result = await service.register(input);
      await service.logout(result.refreshToken);
      await expectAppError(service.refresh(result.refreshToken), 401);
    });

    it('rejects expired sessions', async () => {
      const result = await service.register(input);
      const session = [...sessions.sessions.values()][0]!;
      session.expiresAt = new Date(clock.getTime() - 1000);
      await expectAppError(service.refresh(result.refreshToken), 401);
    });

    it('revokes all sessions when the account was disabled', async () => {
      const result = await service.register(input);
      [...users.users.values()][0]!.isActive = false;
      await expectAppError(service.refresh(result.refreshToken), 403, ERROR_CODES.ACCOUNT_DISABLED);
      expect([...sessions.sessions.values()].every((s) => s.revokedAt)).toBe(true);
    });
  });
});
