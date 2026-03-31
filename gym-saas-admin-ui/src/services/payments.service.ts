import { api } from './api';
import type { CreatePaymentPayload, Payment } from '../types/api';

export async function fetchPayments(params?: {
  subscriptionId?: string;
}): Promise<Payment[]> {
  const res = await api.get<Payment[]>('/payments', {
    params: params?.subscriptionId
      ? { subscriptionId: params.subscriptionId }
      : undefined,
  });
  return res.data;
}

export async function createPayment(
  payload: CreatePaymentPayload,
): Promise<Payment> {
  const res = await api.post<Payment>('/payments', payload);
  return res.data;
}

