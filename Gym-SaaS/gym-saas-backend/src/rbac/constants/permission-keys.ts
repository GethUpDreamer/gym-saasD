/**
 * Canonical permission keys. New modules register keys here and in the seed
 * so roles stay data-driven without touching guard code.
 */
export const PermissionKeys = {
  RBAC_READ: 'rbac.read',
  SETTINGS_MANAGE: 'settings.manage',
  USER_MANAGE: 'user.manage',
  CALENDAR_VIEW: 'calendar.view',
  /** View every member’s events in the organization (org admin). */
  CALENDAR_VIEW_ALL: 'calendar.view_all',
  CALENDAR_MANAGE: 'calendar.manage',
  ATHLETE_VIEW: 'athlete.view',
  ATHLETE_EDIT: 'athlete.edit',
  ATTENDANCE_CHECKIN: 'attendance.checkin',
  PAYMENT_MANAGE: 'payment.manage',
  /** View payment schedule (dates, amounts) on athlete profile and lists. */
  PAYMENT_VIEW_SCHEDULE: 'payment.view_schedule',
  /** Change next payment / period end date on a payment record. */
  PAYMENT_EDIT_NEXT_PAYMENT: 'payment.edit_next_payment',
  USERS_ASSIGN_ROLES: 'users.assign_roles',
} as const;

export type PermissionKey =
  (typeof PermissionKeys)[keyof typeof PermissionKeys];

export const ALL_PERMISSION_KEYS: string[] = Object.values(PermissionKeys);
