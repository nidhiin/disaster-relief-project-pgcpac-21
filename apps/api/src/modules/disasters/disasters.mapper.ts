import type { AffectedAreaDto, DisasterDetailDto, DisasterDto } from '@repo/shared';
import type { AreaRecord, DisasterRecord } from './disasters.types';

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
