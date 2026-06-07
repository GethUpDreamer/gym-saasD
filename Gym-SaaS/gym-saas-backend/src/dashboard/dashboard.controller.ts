import { Controller, Get, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { User } from '../users/entities/user.entity';
import { UserRole } from '../users/enums/user-role.enum';
import { DashboardService } from './dashboard.service';

@Controller('dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('overview')
  getOverview(@CurrentUser() user: User) {
    return this.dashboardService.getOverview(user.organizationId);
  }

  @Get('revenue')
  getRevenue(@CurrentUser() user: User) {
    return this.dashboardService.getRevenue(user.organizationId);
  }

  @Get('attendance')
  getAttendance(@CurrentUser() user: User) {
    return this.dashboardService.getAttendance(user.organizationId);
  }
}
