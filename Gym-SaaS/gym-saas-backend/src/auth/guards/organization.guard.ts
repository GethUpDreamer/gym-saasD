import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { User } from '../../users/entities/user.entity';
import { UserRole } from '../../users/enums/user-role.enum';

@Injectable()
export class OrganizationGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<{
      user?: User;
      params?: Record<string, string>;
      body?: Record<string, unknown>;
      query?: Record<string, string>;
    }>();
    const user = req.user;
    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }
    const requestPath =
      (req as { originalUrl?: string; url?: string }).originalUrl ??
      (req as { originalUrl?: string; url?: string }).url ??
      '';
    if (!requestPath.startsWith('/org/')) {
      return true;
    }

    if (user.role === UserRole.SUPER_ADMIN) {
      return true;
    }
    if (user.role === UserRole.ATHLETE) {
      throw new ForbiddenException('Athlete cannot access organization routes');
    }

    const orgFromParam = req.params?.organizationId;
    const orgFromBody =
      typeof req.body?.organizationId === 'string'
        ? (req.body.organizationId as string)
        : undefined;
    const orgFromQuery = req.query?.organizationId;

    for (const orgCandidate of [orgFromParam, orgFromBody, orgFromQuery]) {
      if (orgCandidate && orgCandidate !== user.organizationId) {
        throw new ForbiddenException(
          'Cross-organization access is not allowed',
        );
      }
    }
    return true;
  }
}
