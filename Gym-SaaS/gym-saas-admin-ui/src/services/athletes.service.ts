import { api } from './api';
import type {
  Athlete,
  AthleteDuePayment,
  CreateAthletePayload,
} from '../types/api';

export type OrgAthletesFilter = 'all' | 'active';

export async function fetchAthletes(
  filter?: OrgAthletesFilter,
): Promise<Athlete[]> {
  const res = await api.get<Athlete[]>('/org/athletes', {
    params: filter === 'active' ? { filter: 'active' } : undefined,
  });
  return res.data;
}

export async function fetchAthletesDuePayments(): Promise<AthleteDuePayment[]> {
  const res = await api.get<AthleteDuePayment[]>('/org/athletes/due-payments');
  return res.data;
}

export async function fetchAthleteById(id: string): Promise<Athlete> {
  const res = await api.get<Athlete>(`/org/athletes/${id}`);
  return res.data;
}

export async function createAthlete(payload: CreateAthletePayload): Promise<Athlete> {
  const res = await api.post<Athlete>('/org/athletes', payload);
  return res.data;
}
