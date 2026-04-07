import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { User } from '../../users/entities/user.entity';
import { UserRole } from '../../users/enums/user-role.enum';

@Injectable()
export class SystemGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context
      .switchToHttp()
      .getRequest<{ user?: User; url?: string }>();
    const user = req.user;
    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }
    if (user.role !== UserRole.SUPER_ADMIN) {
      throw new ForbiddenException('System routes require SUPER_ADMIN');
    }
    return true;
  }
}
