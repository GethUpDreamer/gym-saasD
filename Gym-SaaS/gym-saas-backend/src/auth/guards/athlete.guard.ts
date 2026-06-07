import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { User } from '../../users/entities/user.entity';
import { UserRole } from '../../users/enums/user-role.enum';

@Injectable()
export class AthleteGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<{
      user?: User;
      params?: Record<string, string>;
    }>();
    const user = req.user;
    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }

    // Guard only restricts athlete users; staff/admin flows stay unchanged.
    if (user.role !== UserRole.ATHLETE) return true;

    if (!user.athleteId) {
      throw new ForbiddenException(
        'Athlete user is not linked to athlete profile',
      );
    }

    const targetAthleteId = req.params?.athleteId;
    if (targetAthleteId && targetAthleteId !== user.athleteId) {
      throw new ForbiddenException('Athlete can only access own records');
    }
    return true;
  }
}
