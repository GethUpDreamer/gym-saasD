import { api } from './api';
import type { Category, Organization, SystemDashboard } from '../types/api';

type CreateOrganizationPayload = {
  name: string;
  slug?: string;
  email?: string;
  phone?: string;
  categoryId?: string;
};

type CreateCategoryPayload = {
  name: string;
  description?: string;
  isActive?: boolean;
};

export async function fetchSystemDashboard(): Promise<SystemDashboard> {
  const res = await api.get<SystemDashboard>('/system/dashboard');
  return res.data;
}

export async function fetchSystemOrganizations(): Promise<Organization[]> {
  const res = await api.get<Organization[]>('/system/organizations');
  return res.data;
}

export async function createSystemOrganization(
  payload: CreateOrganizationPayload,
): Promise<Organization> {
  const res = await api.post<Organization>('/system/organizations', payload);
  return res.data;
}

export async function deleteSystemOrganization(id: string): Promise<void> {
  await api.delete(`/system/organizations/${id}`);
}

export async function checkSystemSlug(slug: string): Promise<{
  slug: string;
  available: boolean;
  suggestedSlug: string;
}> {
  const res = await api.get<{
    slug: string;
    available: boolean;
    suggestedSlug: string;
  }>('/system/organizations/check-slug', { params: { slug } });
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

