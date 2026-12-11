import type { ApiSuccess, AuthResponseDto } from '@repo/shared';
import type { LoginInput, RegisterInput } from '@repo/validation';
import { http } from './http';
import { tokenStore } from './token-store';

export const authApi = {
  async login(input: LoginInput): Promise<AuthResponseDto> {
    const { data } = await http.post<ApiSuccess<AuthResponseDto>>('/auth/login', input);
    tokenStore.set(data.data.accessToken);
    return data.data;
  },

  async register(input: RegisterInput): Promise<AuthResponseDto> {
    const { data } = await http.post<ApiSuccess<AuthResponseDto>>('/auth/register', input);
    tokenStore.set(data.data.accessToken);
    return data.data;
  },

  async logout(): Promise<void> {
    try {
      await http.post('/auth/logout');
    } finally {
      tokenStore.clear();
    }
  },
};
