import type { ApiPaginated, ApiSuccess, Role, UserDto } from '@repo/shared';
import type { PaginationInput, UpdateProfileInput } from '@repo/validation';
import { http } from './http';

export const usersApi = {
  async me(signal?: AbortSignal): Promise<UserDto> {
    const { data } = await http.get<ApiSuccess<UserDto>>('/users/me', { signal });
    return data.data;
  },

  async updateMe(input: UpdateProfileInput): Promise<UserDto> {
    const { data } = await http.patch<ApiSuccess<UserDto>>('/users/me', input);
    return data.data;
  },

  async setRoles(id: string, roles: Role[]): Promise<UserDto> {
    const { data } = await http.put<ApiSuccess<UserDto>>(`/users/${id}/roles`, { roles });
    return data.data;
  },

  async list(params: PaginationInput & { search?: string; role?: Role }, signal?: AbortSignal) {
    const { data } = await http.get<ApiPaginated<UserDto>>('/users', { params, signal });
    return data;
  },
};
