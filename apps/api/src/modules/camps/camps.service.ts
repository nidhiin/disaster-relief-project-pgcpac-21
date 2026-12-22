import {
  buildPaginationMeta,
  ROLES,
  toSkipTake,
  type CampDto,
  type CreateCampInput,
  type ListCampsQuery,
  type Paginated,
  type Role,
  type UpdateCampInput,
} from '@repo/shared';
import { ForbiddenError, NotFoundError, ValidationError } from '../../errors';
import type { DisasterRepository } from '../disasters/disasters.repository';
import type { UserRepository } from '../users/users.repository';
import type { CampRecord, CampRepository } from './camps.repository';

export function toCampDto(camp: CampRecord): CampDto {
  return {
    id: camp.id,
    areaId: camp.areaId,
    areaName: camp.areaName,
    disasterId: camp.disasterId,
    disasterName: camp.disasterName,
    managerId: camp.managerId,
    managerName: camp.managerName,
    name: camp.name,
    address: camp.address,
    latitude: camp.latitude,
    longitude: camp.longitude,
    capacity: camp.capacity,
    currentOccupancy: camp.currentOccupancy,
    availablePlaces: camp.capacity - camp.currentOccupancy,
    contactNumber: camp.contactNumber,
    status: camp.status,
    createdAt: camp.createdAt.toISOString(),
    updatedAt: camp.updatedAt.toISOString(),
  };
}

export interface CampActor {
  userId: string;
  roles: Role[];
}

export interface CampService {
  list(query: ListCampsQuery): Promise<Paginated<CampDto>>;
  get(id: string): Promise<CampDto>;
  create(input: CreateCampInput): Promise<CampDto>;
  update(id: string, input: UpdateCampInput): Promise<CampDto>;
  setOccupancy(actor: CampActor, id: string, currentOccupancy: number): Promise<CampDto>;
}

export function createCampService(deps: {
  camps: CampRepository;
  disasters: DisasterRepository;
  users: UserRepository;
}): CampService {
  const { camps, disasters, users } = deps;

  const fieldError = (path: string, message: string) => new ValidationError([{ path, message }]);

  async function getCamp(id: string) {
    const camp = await camps.findById(id);
    if (!camp) throw new NotFoundError('Camp not found');
    return camp;
  }

  async function checkArea(areaId: string) {
    if (!(await disasters.findAreaById(areaId))) throw fieldError('areaId', 'Area not found');
  }

  async function checkManager(managerId: string) {
    const manager = await users.findById(managerId);
    if (!manager?.roles.includes(ROLES.CAMP_MANAGER)) {
      throw fieldError('managerId', 'Choose a user who has the camp manager role');
    }
  }

  return {
    async list({ page, pageSize, search, status, areaId, disasterId }) {
      const { items, total } = await camps.list({
        ...toSkipTake(page, pageSize),
        search,
        status,
        areaId,
        disasterId,
      });
      return {
        items: items.map(toCampDto),
        pagination: buildPaginationMeta(page, pageSize, total),
      };
    },

    async get(id) {
      return toCampDto(await getCamp(id));
    },

    async create(input) {
      await checkArea(input.areaId);
      await checkManager(input.managerId);
      return toCampDto(await camps.create(input));
    },

    async update(id, input) {
      const camp = await getCamp(id);
      if (input.areaId) await checkArea(input.areaId);
      if (input.managerId) await checkManager(input.managerId);
      if (input.capacity !== undefined && input.capacity < camp.currentOccupancy) {
        throw fieldError(
          'capacity',
          `Capacity cannot be below the current occupancy (${camp.currentOccupancy})`,
        );
      }
      return toCampDto(await camps.update(id, input));
    },

    async setOccupancy(actor, id, currentOccupancy) {
      const camp = await getCamp(id);
      const isAdmin = actor.roles.includes(ROLES.ADMIN);
      if (!isAdmin && camp.managerId !== actor.userId) {
        throw new ForbiddenError('Only an admin or the camp manager can change the occupancy');
      }
      if (currentOccupancy > camp.capacity) {
        throw fieldError(
          'currentOccupancy',
          `Occupancy cannot be more than the capacity (${camp.capacity})`,
        );
      }
      return toCampDto(await camps.update(id, { currentOccupancy }));
    },
  };
}
