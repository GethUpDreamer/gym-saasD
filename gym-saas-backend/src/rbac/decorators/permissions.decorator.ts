import { SetMetadata } from '@nestjs/common';

export const PERMISSIONS_KEY = 'permissions';
export const PERMISSIONS_ANY_KEY = 'permissions_any';

/**
 * Require the authenticated user to have every listed permission (AND).
 * Combine with JwtAuthGuard; use after OrganizationGuard when routes are org-scoped.
 */
export const Permissions = (...keys: string[]) =>
  SetMetadata(PERMISSIONS_KEY, keys);

/** Require at least one of the listed permissions (OR). */
export const PermissionsAny = (...keys: string[]) =>
  SetMetadata(PERMISSIONS_ANY_KEY, keys);
