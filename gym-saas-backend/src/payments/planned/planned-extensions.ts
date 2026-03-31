/**
 * Next steps for billing:
 * - Partial payments: split `amountCents` across invoice lines or allow `amountCents` < balance due.
 * - Invoices: `Invoice` + `InvoiceLine` with references to subscription/payment.
 * - Online payments: PSP customer id, payment intent id, webhook idempotency keys.
 */

export const PAYMENT_EXTENSION_ANCHORS = {
  organizationId: 'organizationId',
  athleteId: 'athleteId',
  subscriptionId: 'subscriptionId',
} as const;
