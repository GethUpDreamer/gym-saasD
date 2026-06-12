import { api } from './api';
import type { CreatePaymentPayload, Payment } from '../types/api';

export async function fetchPayments(params?: {
  subscriptionId?: string;
  athleteId?: string;
}): Promise<Payment[]> {
  const query: Record<string, string> = {};
  if (params?.subscriptionId) query.subscriptionId = params.subscriptionId;
  if (params?.athleteId) query.athleteId = params.athleteId;
  const res = await api.get<Payment[]>('/payments', {
    params: Object.keys(query).length ? query : undefined,
  });
  return res.data;
}

export async function createPayment(
  payload: CreatePaymentPayload,
): Promise<Payment> {
  const res = await api.post<Payment>('/payments', payload);
  return res.data;
}

export async function updatePaymentNextDate(
  paymentId: string,
  endDate: string,
): Promise<Payment> {
  const res = await api.patch<Payment>(
    `/payments/${paymentId}/next-payment-date`,
    { endDate },
  );
  return res.data;
}

