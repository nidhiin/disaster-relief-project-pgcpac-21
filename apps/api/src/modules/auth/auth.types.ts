import type { AuthResponseDto } from '@repo/shared';

export interface SessionRecord {
  id: string;
  userId: string;
  tokenHash: string;
  familyId: string;
  expiresAt: Date;
  revokedAt: Date | null;
  revokeReason: string | null;
  replacedById: string | null;
  createdAt: Date;
}

export interface CreateSessionData {
  userId: string;
  tokenHash: string;
  familyId: string;
  expiresAt: Date;
  userAgent?: string | undefined;
  ipAddress?: string | undefined;
}

/** Client metadata stored with a session (for auditing / "active sessions" UIs). */
export interface SessionContext {
  userAgent?: string | undefined;
  ipAddress?: string | undefined;
}

export type RevokeReason = 'logout' | 'rotated' | 'reuse_detected' | 'account_disabled';

/** What the service returns: the public DTO plus the refresh token for the cookie. */
export interface AuthResult extends AuthResponseDto {
  refreshToken: string;
}
