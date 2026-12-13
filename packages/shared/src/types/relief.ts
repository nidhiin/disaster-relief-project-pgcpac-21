import type { CampStatus, DisasterStatus } from '../constants/relief';

/** Dates are ISO strings, coordinates are plain numbers. */
export interface DisasterDto {
  id: string;
  name: string;
  type: string;
  description: string | null;
  severity: string | null;
  startDate: string;
  endDate: string | null;
  status: DisasterStatus;
  createdById: string;
  createdAt: string;
  updatedAt: string;
}

export interface AffectedAreaDto {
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
  createdAt: string;
  updatedAt: string;
}

export interface DisasterDetailDto extends DisasterDto {
  areas: AffectedAreaDto[];
}

export interface CampDto {
  id: string;
  areaId: string;
  areaName: string;
  disasterId: string;
  disasterName: string;
  managerId: string;
  managerName: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  capacity: number;
  currentOccupancy: number;
  /** capacity - currentOccupancy */
  availablePlaces: number;
  contactNumber: string;
  status: CampStatus;
  createdAt: string;
  updatedAt: string;
}
