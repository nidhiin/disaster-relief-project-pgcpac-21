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
