import { api } from './api';
import type { CreateSubscriptionPayload, Subscription } from '../types/api';

export async function fetchSubscriptions(params?: {
  athleteId?: string;
}): Promise<Subscription[]> {
  const res = await api.get<Subscription[]>('/subscriptions', {
    params: params?.athleteId ? { athleteId: params.athleteId } : undefined,
  });
  return res.data;
}

export async function createSubscription(
  payload: CreateSubscriptionPayload,
): Promise<Subscription> {
  const res = await api.post<Subscription>('/subscriptions', payload);
  return res.data;
}

