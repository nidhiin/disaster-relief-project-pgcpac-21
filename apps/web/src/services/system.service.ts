import type { ApiSuccess, HealthDto, ReadinessDto } from '@repo/shared';
import { http } from './http';

export const systemApi = {
  async health(signal?: AbortSignal): Promise<HealthDto> {
    const { data } = await http.get<ApiSuccess<HealthDto>>('/health', { signal });
    return data.data;
  },
  async ready(signal?: AbortSignal): Promise<ReadinessDto> {
    // 503 still carries a body; accept it so the UI can show "not ready".
    const { data } = await http.get<ApiSuccess<ReadinessDto>>('/ready', {
      signal,
      validateStatus: (status) => status === 200 || status === 503,
    });
    return data.data;
  },
};
