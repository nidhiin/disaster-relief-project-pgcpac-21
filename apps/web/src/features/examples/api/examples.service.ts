import type { ApiPaginated, ExampleItemDto } from '@repo/shared';
import type { ListExamplesQuery } from '@repo/validation';
import { http } from '@/services/http';

type Params = Partial<ListExamplesQuery>;

export const examplesApi = {
  async list(params: Params, signal?: AbortSignal): Promise<ApiPaginated<ExampleItemDto>> {
    const { data } = await http.get<ApiPaginated<ExampleItemDto>>('/examples', { params, signal });
    return data;
  },
};
