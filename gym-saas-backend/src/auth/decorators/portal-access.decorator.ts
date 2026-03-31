import { applyDecorators } from '@nestjs/common';
import { UserRole } from '../../users/enums/user-role.enum';
import { Roles } from './roles.decorator';

export function SystemPortal() {
  return applyDecorators(Roles(UserRole.SUPER_ADMIN));
}

export function OrganizationPortal() {
  return applyDecorators(
    Roles(UserRole.ADMIN, UserRole.COACH, UserRole.STAFF),
  );
}

export function AthletePortal() {
  return applyDecorators(Roles(UserRole.ATHLETE));
}

