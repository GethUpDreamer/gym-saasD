import { api } from './api';
import type { Athlete, CreateAthletePayload } from '../types/api';

export async function fetchAthletes(): Promise<Athlete[]> {
  const res = await api.get<Athlete[]>('/athletes');
  return res.data;
}

export async function createAthlete(payload: CreateAthletePayload): Promise<Athlete> {
  const res = await api.post<Athlete>('/athletes', payload);
  return res.data;
}
