import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { NotificationsModule } from './notifications/notifications.module';
import { AuthModule } from './auth/auth.module';
import { DatabaseModule } from './database/database.module';
import { OrganizationsModule } from './organizations/organizations.module';
import { UsersModule } from './users/users.module';
import { AthletesModule } from './athletes/athletes.module';
import { SubscriptionPlansModule } from './subscription-plans/subscription-plans.module';
import { SubscriptionsModule } from './subscriptions/subscriptions.module';
import { PaymentsModule } from './payments/payments.module';
import { AttendanceModule } from './attendance/attendance.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { BadgesPerformanceModule } from './badges-performance/badges-performance.module';
import { PortalsModule } from './portals/portals.module';
import { CategoriesModule } from './categories/categories.module';
import { CalendarModule } from './calendar/calendar.module';
import { RbacModule } from './rbac/rbac.module';
import { RoleModule } from './roles/roles.module';
import { PermissionModule } from './permissions/permissions.module';
import { ServicesCatalogModule } from './services/services.module';
import { AthleteCategoriesModule } from './athlete-categories/athlete-categories.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    NotificationsModule,
    DatabaseModule,
    OrganizationsModule,
    AuthModule,
    UsersModule,
    AthletesModule,
    SubscriptionPlansModule,
    SubscriptionsModule,
    PaymentsModule,
    AttendanceModule,
    DashboardModule,
    BadgesPerformanceModule,
    PortalsModule,
    CategoriesModule,
    RbacModule,
    RoleModule,
    PermissionModule,
    ServicesCatalogModule,
    AthleteCategoriesModule,
    CalendarModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
