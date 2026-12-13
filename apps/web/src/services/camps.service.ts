import type { ApiPaginated, ApiSuccess, CampDto } from '@repo/shared';
import type { PaginationInput, z, createCampSchema, updateCampSchema } from '@repo/validation';
import { http } from './http';

export type CampBody = z.input<typeof createCampSchema>;
export type CampUpdateBody = z.input<typeof updateCampSchema>;

export interface CampFilters extends PaginationInput {
  search?: string;
  status?: string;
  areaId?: string;
  disasterId?: string;
}

export const campsApi = {
  async list(params: CampFilters, signal?: AbortSignal) {
    const { data } = await http.get<ApiPaginated<CampDto>>('/camps', { params, signal });
    return data;
  },

  async get(id: string, signal?: AbortSignal): Promise<CampDto> {
    const { data } = await http.get<ApiSuccess<CampDto>>(`/camps/${id}`, { signal });
    return data.data;
  },

  async create(body: CampBody): Promise<CampDto> {
    const { data } = await http.post<ApiSuccess<CampDto>>('/camps', body);
    return data.data;
  },

  async update(id: string, body: CampUpdateBody): Promise<CampDto> {
    const { data } = await http.patch<ApiSuccess<CampDto>>(`/camps/${id}`, body);
    return data.data;
  },

  async setOccupancy(id: string, currentOccupancy: number): Promise<CampDto> {
    const { data } = await http.patch<ApiSuccess<CampDto>>(`/camps/${id}/occupancy`, {
      currentOccupancy,
    });
    return data.data;
  },
};
