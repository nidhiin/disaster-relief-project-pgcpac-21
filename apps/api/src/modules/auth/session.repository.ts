import type { PrismaClient } from '@repo/database';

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

export interface SessionRepository {
  create(data: CreateSessionData): Promise<SessionRecord>;
  findByTokenHash(tokenHash: string): Promise<SessionRecord | null>;
  /**
   * Atomically marks `oldId` as rotated and creates its replacement.
   * Returns null if another request already rotated it (lost race).
   */
  rotate(oldId: string, next: CreateSessionData): Promise<SessionRecord | null>;
  revoke(id: string, reason: RevokeReason): Promise<void>;
  revokeFamily(familyId: string, reason: RevokeReason): Promise<void>;
  revokeAllForUser(userId: string, reason: RevokeReason): Promise<void>;
  deleteExpired(before: Date): Promise<number>;
}

const truncate = (value: string | undefined, max: number) => value?.slice(0, max);

export function createSessionRepository(prisma: PrismaClient): SessionRepository {
  const toCreateInput = (data: CreateSessionData) => ({
    ...data,
    userAgent: truncate(data.userAgent, 255),
    ipAddress: truncate(data.ipAddress, 45),
  });

  return {
    create: (data) => prisma.session.create({ data: toCreateInput(data) }),

    findByTokenHash: (tokenHash) => prisma.session.findUnique({ where: { tokenHash } }),

    rotate: (oldId, next) =>
      prisma.$transaction(async (tx) => {
        const now = new Date();
        // Conditional update = optimistic lock: only one request can claim the token.
        const claimed = await tx.session.updateMany({
          where: { id: oldId, revokedAt: null },
          data: { revokedAt: now, revokeReason: 'rotated', lastUsedAt: now },
        });
        if (claimed.count === 0) return null;
        const created = await tx.session.create({ data: toCreateInput(next) });
        await tx.session.update({ where: { id: oldId }, data: { replacedById: created.id } });
        return created;
      }),

    async revoke(id, reason) {
      await prisma.session.updateMany({
        where: { id, revokedAt: null },
        data: { revokedAt: new Date(), revokeReason: reason },
      });
    },

    async revokeFamily(familyId, reason) {
      await prisma.session.updateMany({
        where: { familyId, revokedAt: null },
        data: { revokedAt: new Date(), revokeReason: reason },
      });
    },

    async revokeAllForUser(userId, reason) {
      await prisma.session.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date(), revokeReason: reason },
      });
    },

    async deleteExpired(before) {
      const { count } = await prisma.session.deleteMany({ where: { expiresAt: { lt: before } } });
      return count;
    },
  };
}
