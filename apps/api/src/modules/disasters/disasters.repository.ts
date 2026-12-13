import type { Prisma, PrismaClient } from '@repo/database';
import type {
  AreaRecord,
  CreateAreaData,
  CreateDisasterData,
  DisasterRecord,
  ListDisastersParams,
  UpdateAreaData,
  UpdateDisasterData,
} from './disasters.types';

/** All database access for disasters and affected areas. */
export interface DisasterRepository {
  list(params: ListDisastersParams): Promise<{ items: DisasterRecord[]; total: number }>;
  findById(id: string): Promise<DisasterRecord | null>;
  create(data: CreateDisasterData): Promise<DisasterRecord>;
  update(id: string, data: UpdateDisasterData): Promise<DisasterRecord>;
  listAreas(disasterId: string): Promise<AreaRecord[]>;
  findAreaById(id: string): Promise<AreaRecord | null>;
  createArea(data: CreateAreaData): Promise<AreaRecord>;
  updateArea(id: string, data: UpdateAreaData): Promise<AreaRecord>;
}

type AreaRow = Prisma.AffectedAreaGetPayload<object>;

// Prisma returns coordinates and the radius as Decimal; the rest of the app uses plain numbers.
function toAreaRecord(row: AreaRow): AreaRecord {
  return {
    ...row,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    radiusKm: row.radiusKm === null ? null : Number(row.radiusKm),
  };
}

export function createDisasterRepository(prisma: PrismaClient): DisasterRepository {
  return {
    async list({ skip, take, search, type, severity, status }) {
      const where: Prisma.DisasterWhereInput = {
        ...(search ? { name: { contains: search } } : {}),
        ...(type ? { type } : {}),
        ...(severity ? { severity } : {}),
        ...(status ? { status } : {}),
      };
      const [items, total] = await prisma.$transaction([
        prisma.disaster.findMany({ where, skip, take, orderBy: { startDate: 'desc' } }),
        prisma.disaster.count({ where }),
      ]);
      return { items, total };
    },
    findById: (id) => prisma.disaster.findUnique({ where: { id } }),
    create: (data) => prisma.disaster.create({ data }),
    update: (id, data) => prisma.disaster.update({ where: { id }, data }),

    async listAreas(disasterId) {
      const rows = await prisma.affectedArea.findMany({
        where: { disasterId },
        orderBy: { createdAt: 'asc' },
      });
      return rows.map(toAreaRecord);
    },
    async findAreaById(id) {
      const row = await prisma.affectedArea.findUnique({ where: { id } });
      return row && toAreaRecord(row);
    },
    async createArea(data) {
      return toAreaRecord(await prisma.affectedArea.create({ data }));
    },
    async updateArea(id, data) {
      return toAreaRecord(await prisma.affectedArea.update({ where: { id }, data }));
    },
  };
}
