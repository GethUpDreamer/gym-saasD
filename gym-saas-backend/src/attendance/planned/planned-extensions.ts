/**
 * Future check-in channels:
 * - QR: signed short-lived tokens, optional kiosk device id, scan audit table.
 * - Biometric: external matcher id + template reference (never store raw biometrics here).
 */

export const ATTENDANCE_CHANNEL_PLACEHOLDER = {
  qr: 'QR',
  biometric: 'BIOMETRIC',
  manual: 'MANUAL',
} as const;
