import type { AdminDashboardData } from '../types/api';
import { apiClient } from './apiClient';

export const adminApi = {
  async getDashboard(): Promise<AdminDashboardData> {
    const res = await apiClient.get<{ data: AdminDashboardData }>('/admin/dashboard');
    return res.data.data;
  },
};
