import type { PrismaClient, Prisma } from '@repo/database';
import { isRole, type Role } from '@repo/shared';

/** Internal user record (includes the password hash, never sent to clients). */
export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  roles: Role[];
  /** Derived from `status === 'ACTIVE'`. */
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateUserData {
  name: string;
  email: string;
  passwordHash: string;
  roles: Role[];
}

export interface UpdateUserData {
  name?: string;
  email?: string;
}

export interface ListUsersParams {
  skip: number;
  take: number;
  search?: string;
  role?: Role;
}

/** All database access for users. Services depend on this interface, not on Prisma. */
export interface UserRepository {
  findById(id: string): Promise<UserRecord | null>;
  findByEmail(email: string): Promise<UserRecord | null>;
  create(data: CreateUserData): Promise<UserRecord>;
  update(id: string, data: UpdateUserData): Promise<UserRecord>;
  setRoles(id: string, roles: Role[]): Promise<UserRecord>;
  list(params: ListUsersParams): Promise<{ items: UserRecord[]; total: number }>;
}

const withRoles = { userRoles: { include: { role: true } } } satisfies Prisma.UserInclude;
type UserRow = Prisma.UserGetPayload<{ include: typeof withRoles }>;

function toRecord(row: UserRow): UserRecord {
  const { userRoles, status, ...rest } = row;
  return {
    ...rest,
    isActive: status === 'ACTIVE',
    roles: userRoles.map((link) => link.role.name).filter(isRole),
  };
}

export function createUserRepository(prisma: PrismaClient): UserRepository {
  return {
    async findById(id) {
      const row = await prisma.user.findUnique({ where: { id }, include: withRoles });
      return row && toRecord(row);
    },
    async findByEmail(email) {
      const row = await prisma.user.findUnique({ where: { email }, include: withRoles });
      return row && toRecord(row);
    },
    async create({ roles, ...data }) {
      const row = await prisma.user.create({
        data: {
          ...data,
          userRoles: { create: roles.map((name) => ({ role: { connect: { name } } })) },
        },
        include: withRoles,
      });
      return toRecord(row);
    },
    async update(id, data) {
      return toRecord(await prisma.user.update({ where: { id }, data, include: withRoles }));
    },
    async setRoles(id, roles) {
      // Delete the old roles and add the new ones together, so the user is never left with none.
      await prisma.$transaction([
        prisma.userRole.deleteMany({ where: { userId: id } }),
        prisma.user.update({
          where: { id },
          data: { userRoles: { create: roles.map((name) => ({ role: { connect: { name } } })) } },
        }),
      ]);
      return toRecord(await prisma.user.findUniqueOrThrow({ where: { id }, include: withRoles }));
    },
    async list({ skip, take, search, role }) {
      const where = {
        ...(search
          ? { OR: [{ name: { contains: search } }, { email: { contains: search } }] }
          : {}),
        ...(role ? { userRoles: { some: { role: { name: role } } } } : {}),
      };
      const [items, total] = await prisma.$transaction([
        prisma.user.findMany({
          where,
          skip,
          take,
          orderBy: { createdAt: 'desc' },
          include: withRoles,
        }),
        prisma.user.count({ where }),
      ]);
      return { items: items.map(toRecord), total };
    },
  };
}
