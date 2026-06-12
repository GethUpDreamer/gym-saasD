import { OrgPermission } from '../auth/permissions';

export type OrgNavItem = {
  to: string;
  labelKey: string;
  /** If set, item is shown only when the user has this permission. */
  permission?: string;
};

export const ORG_NAV_ITEMS: OrgNavItem[] = [
  { to: '/dashboard', labelKey: 'sidebar.dashboard' },
  { to: '/org/users', labelKey: 'sidebar.users', permission: OrgPermission.USER_MANAGE },
  { to: '/org/calendar', labelKey: 'sidebar.calendar', permission: OrgPermission.CALENDAR_VIEW },
  { to: '/org/athletes', labelKey: 'sidebar.athletes' },
  { to: '/subscriptions', labelKey: 'sidebar.subscriptions' },
  { to: '/attendance', labelKey: 'sidebar.attendance' },
  { to: '/payments', labelKey: 'sidebar.payments' },
  { to: '/badges', labelKey: 'sidebar.badges' },
  { to: '/settings', labelKey: 'sidebar.settings' },
];
