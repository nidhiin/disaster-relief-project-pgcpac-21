import type {
  AffectedAreaDto,
  ApiPaginated,
  ApiSuccess,
  DisasterDetailDto,
  DisasterDto,
} from '@repo/shared';
import type {
  PaginationInput,
  z,
  createAreaSchema,
  createDisasterSchema,
  updateAreaSchema,
  updateDisasterSchema,
} from '@repo/validation';
import { http } from './http';

export type DisasterBody = z.input<typeof createDisasterSchema>;
export type DisasterUpdateBody = z.input<typeof updateDisasterSchema>;
export type AreaBody = z.input<typeof createAreaSchema>;
export type AreaUpdateBody = z.input<typeof updateAreaSchema>;

export interface DisasterFilters extends PaginationInput {
  search?: string;
  type?: string;
  severity?: string;
  status?: string;
}

export const disastersApi = {
  async list(params: DisasterFilters, signal?: AbortSignal) {
    const { data } = await http.get<ApiPaginated<DisasterDto>>('/disasters', { params, signal });
    return data;
  },

  async get(id: string, signal?: AbortSignal): Promise<DisasterDetailDto> {
    const { data } = await http.get<ApiSuccess<DisasterDetailDto>>(`/disasters/${id}`, { signal });
    return data.data;
  },

  async create(body: DisasterBody): Promise<DisasterDto> {
    const { data } = await http.post<ApiSuccess<DisasterDto>>('/disasters', body);
    return data.data;
  },

  async update(id: string, body: DisasterUpdateBody): Promise<DisasterDto> {
    const { data } = await http.patch<ApiSuccess<DisasterDto>>(`/disasters/${id}`, body);
    return data.data;
  },

  async createArea(disasterId: string, body: AreaBody): Promise<AffectedAreaDto> {
    const { data } = await http.post<ApiSuccess<AffectedAreaDto>>(
      `/disasters/${disasterId}/areas`,
      body,
    );
    return data.data;
  },

  async updateArea(areaId: string, body: AreaUpdateBody): Promise<AffectedAreaDto> {
    const { data } = await http.patch<ApiSuccess<AffectedAreaDto>>(
      `/affected-areas/${areaId}`,
      body,
    );
    return data.data;
  },
};
