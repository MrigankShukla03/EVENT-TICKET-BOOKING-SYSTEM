import type { User } from '../types/api';
import { apiClient } from './apiClient';

export interface AuthResponse {
  user: User;
  token: string;
}

export const authApi = {
  async register(payload: { name: string; email: string; password: string }): Promise<AuthResponse> {
    const res = await apiClient.post<{ data: AuthResponse }>('/auth/register', payload);
    return res.data.data;
  },

  async login(payload: { email: string; password: string }): Promise<AuthResponse> {
    const res = await apiClient.post<{ data: AuthResponse }>('/auth/login', payload);
    return res.data.data;
  },

  async me(): Promise<User> {
    const res = await apiClient.get<{ data: { user: User } }>('/auth/me');
    return res.data.data.user;
  },
};
