import { api } from './api';

export type CatalogService = {
  id: string;
  name: string;
  price: string;
  isActive: boolean;
  organizationId: string;
  createdAt: string;
  updatedAt: string;
};

export async function fetchServices(params?: { activeOnly?: boolean }) {
  const res = await api.get<CatalogService[]>('/services', {
    params: params?.activeOnly ? { activeOnly: 'true' } : undefined,
  });
  return res.data;
}

export async function createService(payload: {
  name: string;
  price: number;
  isActive?: boolean;
}) {
  const res = await api.post<CatalogService>('/services', payload);
  return res.data;
}

export async function updateService(
  id: string,
  payload: { name?: string; price?: number; isActive?: boolean },
) {
  const res = await api.patch<CatalogService>(`/services/${id}`, payload);
  return res.data;
}
