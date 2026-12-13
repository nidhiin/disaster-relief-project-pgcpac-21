import { randomUUID } from 'node:crypto';
import type { CreateSessionData, SessionRecord } from '../../src/modules/auth/session.repository';
import type { SessionRepository } from '../../src/modules/auth/session.repository';
import type { UserRepository } from '../../src/modules/users/users.repository';
import type { CampRepository } from '../../src/modules/camps/camps.repository';
import type { CampRecord } from '../../src/modules/camps/camps.repository';
import type { DisasterRepository } from '../../src/modules/disasters/disasters.repository';
import type { AreaRecord, DisasterRecord } from '../../src/modules/disasters/disasters.repository';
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

export function createInMemoryDisasterRepository() {
  const disasters = new Map<string, DisasterRecord>();
  const areas = new Map<string, AreaRecord>();
  const repo: DisasterRepository = {
    async list({ skip, take, search, type, severity, status }) {
      const all = [...disasters.values()]
        .filter((d) => !search || d.name.includes(search))
        .filter((d) => !type || d.type === type)
        .filter((d) => !severity || d.severity === severity)
        .filter((d) => !status || d.status === status);
      return { items: all.slice(skip, skip + take), total: all.length };
    },
    findById: async (id) => disasters.get(id) ?? null,
    async create(data) {
      const now = new Date();
      const disaster: DisasterRecord = {
        id: randomUUID(),
        description: null,
        severity: null,
        endDate: null,
        status: 'ACTIVE',
        createdAt: now,
        updatedAt: now,
        ...data,
      } as DisasterRecord;
      disasters.set(disaster.id, disaster);
      return disaster;
    },
    async update(id, data) {
      const disaster = disasters.get(id);
      if (!disaster) throw new Error('not found');
      Object.assign(disaster, data, { updatedAt: new Date() });
      return disaster;
    },
    listAreas: async (disasterId) => [...areas.values()].filter((a) => a.disasterId === disasterId),
    findAreaById: async (id) => areas.get(id) ?? null,
    async createArea(data) {
      const now = new Date();
      const area = {
        id: randomUUID(),
        district: null,
        state: null,
        severity: null,
        affectedPopulation: null,
        radiusKm: null,
        description: null,
        createdAt: now,
        updatedAt: now,
        ...data,
      } as AreaRecord;
      areas.set(area.id, area);
      return area;
    },
    async updateArea(id, data) {
      const area = areas.get(id);
      if (!area) throw new Error('not found');
      Object.assign(area, data, { updatedAt: new Date() });
      return area;
    },
  };
  return { repo, disasters, areas };
}

/** Camps keep only ids; area, disaster and manager names are looked up when a camp is read. */
export function createInMemoryCampRepository(disasters: DisasterRepository, users: UserRepository) {
  type Stored = Omit<CampRecord, 'areaName' | 'disasterId' | 'disasterName' | 'managerName'>;
  const camps = new Map<string, Stored>();

  async function toRecord(camp: Stored): Promise<CampRecord> {
    const area = await disasters.findAreaById(camp.areaId);
    const disaster = area && (await disasters.findById(area.disasterId));
    const manager = await users.findById(camp.managerId);
    return {
      ...camp,
      areaName: area?.name ?? '',
      disasterId: area?.disasterId ?? '',
      disasterName: disaster?.name ?? '',
      managerName: manager?.name ?? '',
    };
  }

  const repo: CampRepository = {
    async list({ skip, take, search, status, areaId, disasterId }) {
      const records = await Promise.all([...camps.values()].map(toRecord));
      const all = records
        .filter((c) => !search || c.name.includes(search))
        .filter((c) => !status || c.status === status)
        .filter((c) => !areaId || c.areaId === areaId)
        .filter((c) => !disasterId || c.disasterId === disasterId);
      return { items: all.slice(skip, skip + take), total: all.length };
    },
    async findById(id) {
      const camp = camps.get(id);
      return camp ? toRecord(camp) : null;
    },
    async create(data) {
      const now = new Date();
      const camp: Stored = {
        id: randomUUID(),
        currentOccupancy: 0,
        status: 'ACTIVE',
        createdAt: now,
        updatedAt: now,
        ...data,
      };
      camps.set(camp.id, camp);
      return toRecord(camp);
    },
    async update(id, data) {
      const camp = camps.get(id);
      if (!camp) throw new Error('not found');
      Object.assign(camp, data, { updatedAt: new Date() });
      return toRecord(camp);
    },
  };
  return { repo, camps };
}
