import { api } from './api';
import type { CreateSubscriptionPayload, Subscription } from '../types/api';

export async function fetchSubscriptions(params?: {
  athleteId?: string;
}): Promise<Subscription[]> {
  if (params?.athleteId) {
    const res = await api.get<Subscription>(`/subscriptions/${params.athleteId}`);
    return [res.data];
  }
  const res = await api.get<Subscription[]>('/subscriptions');
  return res.data;
}

export async function createSubscription(
  payload: CreateSubscriptionPayload,
): Promise<Subscription> {
  const res = await api.post<Subscription>('/subscriptions', payload);
  return res.data;
}

