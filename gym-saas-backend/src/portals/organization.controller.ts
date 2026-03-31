import { Controller, Get, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { OrganizationPortal } from '../auth/decorators/portal-access.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OrganizationGuard } from '../auth/guards/organization.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { DashboardService } from '../dashboard/dashboard.service';
import { User } from '../users/entities/user.entity';

@Controller('org')
@UseGuards(JwtAuthGuard, RolesGuard, OrganizationGuard)
@OrganizationPortal()
export class OrganizationController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('dashboard')
  async getDashboard(@CurrentUser() user: User) {
    const [overview, revenue, attendance] = await Promise.all([
      this.dashboardService.getOverview(user.organizationId),
      this.dashboardService.getRevenue(user.organizationId),
      this.dashboardService.getAttendance(user.organizationId),
    ]);
    return { overview, revenue, attendance };
  }
}

