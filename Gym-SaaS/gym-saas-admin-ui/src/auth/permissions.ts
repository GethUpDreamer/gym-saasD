/** Must match backend `PermissionKeys` (org portal). */
export const OrgPermission = {
  SETTINGS_MANAGE: 'settings.manage',
  USER_MANAGE: 'user.manage',
  RBAC_READ: 'rbac.read',
  CALENDAR_VIEW: 'calendar.view',
  CALENDAR_VIEW_ALL: 'calendar.view_all',
  CALENDAR_MANAGE: 'calendar.manage',
  PAYMENT_MANAGE: 'payment.manage',
  PAYMENT_VIEW_SCHEDULE: 'payment.view_schedule',
  PAYMENT_EDIT_NEXT_PAYMENT: 'payment.edit_next_payment',
} as const;
