import { api } from './api';
import type { SubscriptionPlan } from '../types/api';

export async function fetchSubscriptionPlans(): Promise<SubscriptionPlan[]> {
  const res = await api.get<SubscriptionPlan[]>('/subscription-plans');
  return res.data;
}

