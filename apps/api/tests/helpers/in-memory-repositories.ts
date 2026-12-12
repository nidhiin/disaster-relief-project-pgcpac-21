import { randomUUID } from 'node:crypto';
import type { CreateSessionData, SessionRecord } from '../../src/modules/auth/session.repository';
import type { SessionRepository } from '../../src/modules/auth/session.repository';
import type { UserRepository } from '../../src/modules/users/users.repository';
import type { UserRecord } from '../../src/modules/users/users.repository';

/** In-memory fakes with the same behaviour as the Prisma repositories. */
export function createInMemoryUserRepository(initial: UserRecord[] = []) {
  const users = new Map(initial.map((user) => [user.id, { ...user }]));
  const repo: UserRepository = {
    findById: async (id) => users.get(id) ?? null,
    findByEmail: async (email) => [...users.values()].find((u) => u.email === email) ?? null,
    async create(data) {
      const now = new Date();
      const user: UserRecord = {
        id: randomUUID(),
        isActive: true,
        createdAt: now,
        updatedAt: now,
        ...data,
      };
      users.set(user.id, user);
      return user;
    },
    async update(id, data) {
      const user = users.get(id);
      if (!user) throw new Error('not found');
      Object.assign(user, data, { updatedAt: new Date() });
      return user;
    },
    async setRoles(id, roles) {
      const user = users.get(id);
      if (!user) throw new Error('not found');
      user.roles = roles;
      return user;
    },
    async list({ skip, take, search, role }) {
      const all = [...users.values()]
        .filter((u) => !search || u.name.includes(search) || u.email.includes(search))
        .filter((u) => !role || u.roles.includes(role));
      return { items: all.slice(skip, skip + take), total: all.length };
    },
  };
  return { repo, users };
}

export function createInMemorySessionRepository() {
  const sessions = new Map<string, SessionRecord>();
  const build = (data: CreateSessionData): SessionRecord => ({
    id: randomUUID(),
    userId: data.userId,
    tokenHash: data.tokenHash,
    familyId: data.familyId,
    expiresAt: data.expiresAt,
    revokedAt: null,
    revokeReason: null,
    replacedById: null,
    createdAt: new Date(),
  });
  const revokeWhere = (predicate: (s: SessionRecord) => boolean, reason: string) => {
    for (const s of sessions.values()) {
      if (predicate(s) && !s.revokedAt)
        Object.assign(s, { revokedAt: new Date(), revokeReason: reason });
    }
  };

  const repo: SessionRepository = {
    async create(data) {
      const session = build(data);
      sessions.set(session.id, session);
      return session;
    },
    findByTokenHash: async (hash) =>
      [...sessions.values()].find((s) => s.tokenHash === hash) ?? null,
    async rotate(oldId, next) {
      const old = sessions.get(oldId);
      if (!old || old.revokedAt) return null;
      const created = build(next);
      sessions.set(created.id, created);
      Object.assign(old, {
        revokedAt: new Date(),
        revokeReason: 'rotated',
        replacedById: created.id,
      });
      return created;
    },
    revoke: async (id, reason) => revokeWhere((s) => s.id === id, reason),
    revokeFamily: async (familyId, reason) => revokeWhere((s) => s.familyId === familyId, reason),
    revokeAllForUser: async (userId, reason) => revokeWhere((s) => s.userId === userId, reason),
    async deleteExpired(before) {
      let count = 0;
      for (const [id, s] of sessions) {
        if (s.expiresAt < before) {
          sessions.delete(id);
          count++;
        }
      }
      return count;
    },
  };
  return { repo, sessions };
}
