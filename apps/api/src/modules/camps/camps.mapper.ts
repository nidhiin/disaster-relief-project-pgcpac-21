import type { CampDto } from '@repo/shared';
import type { CampRecord } from './camps.types';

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
