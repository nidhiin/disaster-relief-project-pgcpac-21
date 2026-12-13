import type { Prisma, PrismaClient } from '@repo/database';
import type { CampRecord, CreateCampData, ListCampsParams, UpdateCampData } from './camps.types';

/** All database access for relief camps. */
export interface CampRepository {
  list(params: ListCampsParams): Promise<{ items: CampRecord[]; total: number }>;
  findById(id: string): Promise<CampRecord | null>;
  create(data: CreateCampData): Promise<CampRecord>;
  update(id: string, data: UpdateCampData): Promise<CampRecord>;
}

// Load the area (with its disaster) and the manager so the DTO can show their names.
const withNames = {
  area: { include: { disaster: true } },
  manager: true,
} satisfies Prisma.ReliefCampInclude;
type CampRow = Prisma.ReliefCampGetPayload<{ include: typeof withNames }>;

function toRecord({ area, manager, ...camp }: CampRow): CampRecord {
  return {
    ...camp,
    latitude: Number(camp.latitude),
    longitude: Number(camp.longitude),
    areaName: area.name,
    disasterId: area.disasterId,
    disasterName: area.disaster.name,
    managerName: manager.name,
  };
}

export function createCampRepository(prisma: PrismaClient): CampRepository {
  return {
    async list({ skip, take, search, status, areaId, disasterId }) {
      const where: Prisma.ReliefCampWhereInput = {
        ...(search ? { name: { contains: search } } : {}),
        ...(status ? { status } : {}),
        ...(areaId ? { areaId } : {}),
        ...(disasterId ? { area: { disasterId } } : {}),
      };
      const [rows, total] = await prisma.$transaction([
        prisma.reliefCamp.findMany({
          where,
          skip,
          take,
          orderBy: { createdAt: 'desc' },
          include: withNames,
        }),
        prisma.reliefCamp.count({ where }),
      ]);
      return { items: rows.map(toRecord), total };
    },
    async findById(id) {
      const row = await prisma.reliefCamp.findUnique({ where: { id }, include: withNames });
      return row && toRecord(row);
    },
    async create(data) {
      return toRecord(await prisma.reliefCamp.create({ data, include: withNames }));
    },
    async update(id, data) {
      return toRecord(await prisma.reliefCamp.update({ where: { id }, data, include: withNames }));
    },
  };
}
