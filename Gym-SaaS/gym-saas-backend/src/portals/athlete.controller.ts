import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AthletePortal } from '../auth/decorators/portal-access.decorator';
import { AthleteGuard } from '../auth/guards/athlete.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AthletesService } from '../athletes/athletes.service';
import { AttendanceService } from '../attendance/attendance.service';
import { PerformanceHistoryQueryDto } from '../badges-performance/dto/performance-history-query.dto';
import { PerformanceProgressQueryDto } from '../badges-performance/dto/performance-progress-query.dto';
import { BadgesPerformanceService } from '../badges-performance/badges-performance.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { User } from '../users/entities/user.entity';

@Controller('athlete')
@UseGuards(JwtAuthGuard, RolesGuard, AthleteGuard)
@AthletePortal()
export class AthleteController {
  constructor(
    private readonly athletesService: AthletesService,
    private readonly subscriptionsService: SubscriptionsService,
    private readonly attendanceService: AttendanceService,
    private readonly badgesPerformanceService: BadgesPerformanceService,
  ) {}

  @Get('profile')
  getOwnProfile(@CurrentUser() user: User) {
    return this.athletesService.findOne(user.organizationId, user.athleteId!);
  }

  @Get('subscriptions')
  getOwnSubscriptions(@CurrentUser() user: User) {
    return this.subscriptionsService.findByAthlete(
      user.organizationId,
      user.athleteId!,
    );
  }

  @Get('attendance')
  getOwnAttendance(
    @CurrentUser() user: User,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.attendanceService.findHistoryForAthlete(
      user.organizationId,
      user.athleteId!,
      from,
      to,
    );
  }

  @Get('performance/history')
  getOwnPerformanceHistory(
    @CurrentUser() user: User,
    @Query() query: PerformanceHistoryQueryDto,
  ) {
    return this.badgesPerformanceService.getPerformanceHistory(
      user.organizationId,
      user.athleteId!,
      query,
    );
  }

  @Get('performance/progress')
  getOwnPerformanceProgress(
    @CurrentUser() user: User,
    @Query() query: PerformanceProgressQueryDto,
  ) {
    return this.badgesPerformanceService.getProgressOverTime(
      user.organizationId,
      user.athleteId!,
      query,
    );
  }

  @Get('badges')
  getOwnBadges(@CurrentUser() user: User) {
    return this.badgesPerformanceService.getAthleteBadges(
      user.organizationId,
      user.athleteId!,
    );
  }
}
