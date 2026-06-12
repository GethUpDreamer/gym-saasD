/** Seeded accounts from SystemUsersSeedService — dev login helpers only. */
export const DEV_DEFAULT_ORG_ID = '779e1a88-1027-4ac0-bb29-61ce602ea823';

export const DEV_TEST_ORGANIZATIONS = [
  {
    id: DEV_DEFAULT_ORG_ID,
    label: 'Default Gym',
  },
] as const;

export const DEV_TEST_EMAILS = [
  { value: 'superadmin@saas.com', label: 'Super Admin (system portal)' },
  { value: 'admin@default-gym.local', label: 'Org Admin (default gym)' },
] as const;

export const DEV_TEST_PASSWORDS = [{ value: 'Admin1234!', label: 'Admin1234!' }] as const;

export const DEV_TEST_ACCOUNT_PRESETS = [
  {
    id: 'super-admin',
    label: 'Super Admin',
    organizationId: DEV_DEFAULT_ORG_ID,
    email: 'superadmin@saas.com',
    password: 'Admin1234!',
  },
  {
    id: 'org-admin',
    label: 'Org Admin',
    organizationId: DEV_DEFAULT_ORG_ID,
    email: 'admin@default-gym.local',
    password: 'Admin1234!',
  },
] as const;
