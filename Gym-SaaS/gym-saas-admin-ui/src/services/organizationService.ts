import { api } from './api';
import type { Organization } from '../types/api';

export type CreateOrganizationPayload = {
  name: string;
  slug?: string;
  email?: string;
  phone?: string;
  categoryId?: string;
  subscriptionPlan?: string;
  isActive?: boolean;
};

export type UpdateOrganizationPayload = Partial<CreateOrganizationPayload> & {
  slug?: string;
};

export async function fetchOrganizations(
  search?: string,
  status?: string,
): Promise<Organization[]> {
  const params: Record<string, string> = {};
  if (search?.trim()) params.search = search.trim();
  if (status?.trim()) params.status = status.trim();
  const res = await api.get<Organization[]>('/system/organizations', {
    params: Object.keys(params).length ? params : undefined,
  });
  return res.data;
}

export async function fetchOrganizationById(id: string): Promise<Organization> {
  const res = await api.get<Organization>(`/system/organizations/${id}`);
  return res.data;
}

export async function createOrganization(
  payload: CreateOrganizationPayload,
): Promise<Organization> {
  const res = await api.post<Organization>('/system/organizations', payload);
  return res.data;
}

export async function updateOrganization(
  id: string,
  payload: UpdateOrganizationPayload,
): Promise<Organization> {
  const res = await api.patch<Organization>(`/system/organizations/${id}`, payload);
  return res.data;
}

export async function patchOrganizationStatus(
  id: string,
  isActive: boolean,
): Promise<Organization> {
  const res = await api.patch<Organization>(`/system/organizations/${id}/status`, {
    isActive,
  });
  return res.data;
}

export async function deleteOrganization(id: string): Promise<void> {
  await api.delete(`/system/organizations/${id}`);
}

export async function checkOrganizationSlugAvailability(slug: string): Promise<{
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
