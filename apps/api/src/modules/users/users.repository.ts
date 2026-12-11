import type { PrismaClient } from '@repo/database';
import type { CreateUserData, ListUsersParams, UpdateUserData, UserRecord } from './users.types';

/** All database access for users. Services depend on this interface, not on Prisma. */
export interface UserRepository {
  findById(id: string): Promise<UserRecord | null>;
  findByEmail(email: string): Promise<UserRecord | null>;
  create(data: CreateUserData): Promise<UserRecord>;
  update(id: string, data: UpdateUserData): Promise<UserRecord>;
  list(params: ListUsersParams): Promise<{ items: UserRecord[]; total: number }>;
}

export function createUserRepository(prisma: PrismaClient): UserRepository {
  return {
    findById: (id) => prisma.user.findUnique({ where: { id } }),
    findByEmail: (email) => prisma.user.findUnique({ where: { email } }),
    create: (data) => prisma.user.create({ data }),
    update: (id, data) => prisma.user.update({ where: { id }, data }),
    async list({ skip, take, search }) {
      const where = search
        ? { OR: [{ name: { contains: search } }, { email: { contains: search } }] }
        : {};
      const [items, total] = await prisma.$transaction([
        prisma.user.findMany({ where, skip, take, orderBy: { createdAt: 'desc' } }),
        prisma.user.count({ where }),
      ]);
      return { items, total };
    },
  };
}
