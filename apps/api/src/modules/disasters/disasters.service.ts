import {
  buildPaginationMeta,
  toSkipTake,
  type AffectedAreaDto,
  type CreateAreaInput,
  type CreateDisasterInput,
  type ListDisastersQuery,
  type UpdateAreaInput,
  type UpdateDisasterInput,
  type DisasterDetailDto,
  type DisasterDto,
  type Paginated,
} from '@repo/shared';
import { NotFoundError, ValidationError } from '../../errors';
import type { AreaRecord, DisasterRecord, DisasterRepository } from './disasters.repository';

export function toDisasterDto(d: DisasterRecord): DisasterDto {
  return {
    id: d.id,
    name: d.name,
    type: d.type,
    description: d.description,
    severity: d.severity,
    startDate: d.startDate.toISOString(),
    endDate: d.endDate?.toISOString() ?? null,
    status: d.status,
    createdById: d.createdById,
    createdAt: d.createdAt.toISOString(),
    updatedAt: d.updatedAt.toISOString(),
  };
}

export function toAreaDto(a: AreaRecord): AffectedAreaDto {
  return {
    id: a.id,
    disasterId: a.disasterId,
    name: a.name,
    district: a.district,
    state: a.state,
    latitude: a.latitude,
    longitude: a.longitude,
    severity: a.severity,
    affectedPopulation: a.affectedPopulation,
    radiusKm: a.radiusKm,
    description: a.description,
    createdAt: a.createdAt.toISOString(),
    updatedAt: a.updatedAt.toISOString(),
  };
}

export function toDisasterDetailDto(d: DisasterRecord, areas: AreaRecord[]): DisasterDetailDto {
  return { ...toDisasterDto(d), areas: areas.map(toAreaDto) };
}

export interface DisasterService {
  list(query: ListDisastersQuery): Promise<Paginated<DisasterDto>>;
  get(id: string): Promise<DisasterDetailDto>;
  create(actorId: string, input: CreateDisasterInput): Promise<DisasterDto>;
  update(id: string, input: UpdateDisasterInput): Promise<DisasterDto>;
  listAreas(disasterId: string): Promise<AffectedAreaDto[]>;
  createArea(disasterId: string, input: CreateAreaInput): Promise<AffectedAreaDto>;
  updateArea(areaId: string, input: UpdateAreaInput): Promise<AffectedAreaDto>;
}

export function createDisasterService(deps: { disasters: DisasterRepository }): DisasterService {
  const { disasters } = deps;

  async function getDisaster(id: string) {
    const disaster = await disasters.findById(id);
    if (!disaster) throw new NotFoundError('Disaster not found');
    return disaster;
  }

  return {
    async list({ page, pageSize, search, type, severity, status }) {
      const { items, total } = await disasters.list({
        ...toSkipTake(page, pageSize),
        search,
        type,
        severity,
        status,
      });
      return {
        items: items.map(toDisasterDto),
        pagination: buildPaginationMeta(page, pageSize, total),
      };
    },

    async get(id) {
      const disaster = await getDisaster(id);
      return toDisasterDetailDto(disaster, await disasters.listAreas(id));
    },

    async create(actorId, input) {
      return toDisasterDto(await disasters.create({ ...input, createdById: actorId }));
    },

    async update(id, input) {
      const disaster = await getDisaster(id);
      // The end date must not be before the start date, using the new value if one was sent.
      const start = input.startDate ?? disaster.startDate;
      const end = input.endDate ?? disaster.endDate;
      if ((input.startDate || input.endDate) && end && end < start) {
        throw new ValidationError([
          { path: 'endDate', message: 'End date cannot be before the start date' },
        ]);
      }
      const data = { ...input };
      // Closing a disaster without an end date ends it now.
      if (input.status === 'CLOSED' && !end) data.endDate = new Date();
      return toDisasterDto(await disasters.update(id, data));
    },

    async listAreas(disasterId) {
      await getDisaster(disasterId);
      return (await disasters.listAreas(disasterId)).map(toAreaDto);
    },

    async createArea(disasterId, input) {
      await getDisaster(disasterId);
      return toAreaDto(await disasters.createArea({ ...input, disasterId }));
    },

    async updateArea(areaId, input) {
      if (!(await disasters.findAreaById(areaId))) throw new NotFoundError('Area not found');
      return toAreaDto(await disasters.updateArea(areaId, input));
    },
  };
}
