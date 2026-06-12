import type { OrgAthleteCategory } from '../types/api';
import { api } from './api';

export async function fetchAthleteCategories(params?: { activeOnly?: boolean }) {
  const res = await api.get<OrgAthleteCategory[]>('/athlete-categories', {
    params: params?.activeOnly ? { activeOnly: 'true' } : undefined,
  });
  return res.data;
}

export async function createAthleteCategory(payload: {
  name: string;
  isActive?: boolean;
}) {
  const res = await api.post<OrgAthleteCategory>('/athlete-categories', payload);
  return res.data;
}

export async function updateAthleteCategory(
  id: string,
  payload: { name?: string; isActive?: boolean },
) {
  const res = await api.patch<OrgAthleteCategory>(
    `/athlete-categories/${id}`,
    payload,
  );
  return res.data;
}
