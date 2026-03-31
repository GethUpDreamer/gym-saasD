import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { User } from '../../users/entities/user.entity';
import { UserRole } from '../../users/enums/user-role.enum';
import { ROLES_KEY } from '../decorators/roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!requiredRoles?.length) {
      return true;
    }
    const request = context.switchToHttp().getRequest<{
      user?: User;
      originalUrl?: string;
      url?: string;
    }>();
    const user = request.user;
    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }
    const path: string = request?.originalUrl ?? request?.url ?? '';
    if (!this.isPortalAllowedForRole(user.role, path)) {
      throw new ForbiddenException('Insufficient role for this portal');
    }

    if (!this.hasRequiredRole(user.role, requiredRoles)) {
      throw new ForbiddenException('Insufficient role for this resource');
    }
    return true;
  }

  private isPortalAllowedForRole(role: UserRole, path: string): boolean {
    if (path.startsWith('/system/')) {
      return role === UserRole.SUPER_ADMIN;
    }
    if (path.startsWith('/org/')) {
      return (
        role === UserRole.ADMIN ||
        role === UserRole.COACH ||
        role === UserRole.STAFF
      );
    }
    if (path.startsWith('/athlete/')) {
      return role === UserRole.ATHLETE;
    }
    return true;
  }

  private hasRequiredRole(
    current: UserRole,
    required: UserRole[],
  ): boolean {
    if (required.includes(current)) return true;

    // Role hierarchy for multi-portal SaaS:
    // SUPER_ADMIN > ADMIN > COACH > STAFF
    if (current === UserRole.SUPER_ADMIN) {
      return !required.includes(UserRole.ATHLETE);
    }
    if (current === UserRole.ADMIN) {
      return (
        required.includes(UserRole.COACH) || required.includes(UserRole.STAFF)
      );
    }
    if (current === UserRole.COACH) {
      return required.includes(UserRole.STAFF);
    }
    return false;
  }
}
