import { Module } from '@nestjs/common';
import { AthletesModule } from '../athletes/athletes.module';
import { AttendanceModule } from '../attendance/attendance.module';
import { AuthModule } from '../auth/auth.module';
import { BadgesPerformanceModule } from '../badges-performance/badges-performance.module';
import { DashboardModule } from '../dashboard/dashboard.module';
import { OrganizationsModule } from '../organizations/organizations.module';
import { SubscriptionsModule } from '../subscriptions/subscriptions.module';
import { AthleteController } from './athlete.controller';
import { OrganizationAthletesController } from './organization-athletes.controller';
import { OrganizationController } from './organization.controller';
import { SystemController } from './system.controller';

@Module({
  imports: [
    AuthModule,
    OrganizationsModule,
    DashboardModule,
    AthletesModule,
    SubscriptionsModule,
    AttendanceModule,
    BadgesPerformanceModule,
  ],
  controllers: [
    SystemController,
    OrganizationController,
    OrganizationAthletesController,
    AthleteController,
  ],
})
export class PortalsModule {}

