import type { CampStatus } from '@repo/shared';

/** Internal camp record: the camp plus the names shown in lists. */
export interface CampRecord {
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
  contactNumber: string;
  status: CampStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateCampData {
  areaId: string;
  managerId: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  capacity: number;
  contactNumber: string;
}

export type UpdateCampData = Partial<CreateCampData> & {
  status?: CampStatus | undefined;
  currentOccupancy?: number | undefined;
};

export interface ListCampsParams {
  skip: number;
  take: number;
  search?: string | undefined;
  status?: CampStatus | undefined;
  areaId?: string | undefined;
  disasterId?: string | undefined;
}
