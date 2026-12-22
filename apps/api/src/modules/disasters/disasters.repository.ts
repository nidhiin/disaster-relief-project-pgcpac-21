import type { Prisma, PrismaClient } from '@repo/database';
import type { DisasterStatus } from '@repo/shared';

/** Internal records (dates are Dates, coordinates are numbers). */
export interface DisasterRecord {
  id: string;
  name: string;
  type: string;
  description: string | null;
  severity: string | null;
  startDate: Date;
  endDate: Date | null;
  status: DisasterStatus;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface AreaRecord {
  id: string;
  disasterId: string;
  name: string;
  district: string | null;
  state: string | null;
  latitude: number;
  longitude: number;
  severity: string | null;
  affectedPopulation: number | null;
  radiusKm: number | null;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateDisasterData {
  name: string;
  type: string;
  description?: string | undefined;
  severity?: string | undefined;
  startDate: Date;
  endDate?: Date | undefined;
  createdById: string;
}

export interface UpdateDisasterData {
  name?: string | undefined;
  type?: string | undefined;
  description?: string | undefined;
  severity?: string | undefined;
  startDate?: Date | undefined;
  endDate?: Date | undefined;
  status?: DisasterStatus | undefined;
}

export interface ListDisastersParams {
  skip: number;
  take: number;
  search?: string | undefined;
  type?: string | undefined;
  severity?: string | undefined;
  status?: DisasterStatus | undefined;
}

export interface CreateAreaData {
  disasterId: string;
  name: string;
  district?: string | undefined;
  state?: string | undefined;
  latitude: number;
  longitude: number;
  severity?: string | undefined;
  affectedPopulation?: number | undefined;
  radiusKm?: number | undefined;
  description?: string | undefined;
}

export type UpdateAreaData = Partial<Omit<CreateAreaData, 'disasterId'>>;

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
