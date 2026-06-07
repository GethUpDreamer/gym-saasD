import { api } from './api';
import type {
  Category,
  SystemChartRange,
  SystemCharts,
  SystemDashboard,
} from '../types/api';

type CreateCategoryPayload = {
  name: string;
  description?: string;
  isActive?: boolean;
};

export async function fetchSystemDashboard(): Promise<SystemDashboard> {
  const res = await api.get<SystemDashboard>('/system/dashboard');
  return res.data;
}

export async function fetchSystemCharts(
  range: SystemChartRange = '30d',
): Promise<SystemCharts> {
  const res = await api.get<SystemCharts>('/system/dashboard/charts', {
    params: { range },
  });
  return res.data;
}

export async function fetchSystemCategories(
  includeInactive = true,
): Promise<Category[]> {
  const res = await api.get<Category[]>('/system/categories', {
    params: { includeInactive },
  });
  return res.data;
}

export async function createSystemCategory(
  payload: CreateCategoryPayload,
): Promise<Category> {
  const res = await api.post<Category>('/system/categories', payload);
  return res.data;
}

export async function updateSystemCategory(
  id: string,
  payload: Partial<CreateCategoryPayload>,
): Promise<Category> {
  const res = await api.put<Category>(`/system/categories/${id}`, payload);
  return res.data;
}

export async function deactivateSystemCategory(id: string): Promise<void> {
  await api.delete(`/system/categories/${id}`);
}

