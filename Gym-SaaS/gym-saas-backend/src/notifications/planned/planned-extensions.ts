/**
 * Next steps:
 * - Queue outbound messages (BullMQ / SQS) so HTTP handlers stay fast.
 * - SMS/WhatsApp: parallel channel interface, e.g. `NotificationChannel.send()`.
 */

export const NOTIFICATION_CHANNELS = ['email', 'sms', 'whatsapp'] as const;
