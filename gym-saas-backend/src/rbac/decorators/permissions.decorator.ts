import { SetMetadata } from '@nestjs/common';

export const PERMISSIONS_KEY = 'permissions';

/**
 * Require the authenticated user to have every listed permission (AND).
 * Combine with JwtAuthGuard; use after OrganizationGuard when routes are org-scoped.
 */
export const Permissions = (...keys: string[]) =>
  SetMetadata(PERMISSIONS_KEY, keys);
