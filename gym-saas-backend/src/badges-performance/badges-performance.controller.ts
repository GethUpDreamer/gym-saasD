import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { User } from '../users/entities/user.entity';
import { UserRole } from '../users/enums/user-role.enum';
import { CreateBadgeDto } from './dto/create-badge.dto';
import { AssignBadgeDto } from './dto/assign-badge.dto';
import { UpdateBadgeDto } from './dto/update-badge.dto';
import { CreatePerformanceRecordDto } from './dto/create-performance-record.dto';
import { PerformanceHistoryQueryDto } from './dto/performance-history-query.dto';
import { PerformanceProgressQueryDto } from './dto/performance-progress-query.dto';
import { BadgesPerformanceService } from './badges-performance.service';

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class BadgesPerformanceController {
  constructor(private readonly service: BadgesPerformanceService) {}

  // Badges
  @Post('badges')
  @Roles(UserRole.ADMIN)
  createBadge(@CurrentUser() user: User, @Body() dto: CreateBadgeDto) {
    return this.service.createBadge(user.organizationId, dto);
  }

  @Get('badges')
  @Roles(UserRole.ADMIN, UserRole.COACH, UserRole.STAFF)
  listBadges(@CurrentUser() user: User) {
    return this.service.listBadges(user.organizationId);
  }

  @Get('badges/:id')
  @Roles(UserRole.ADMIN, UserRole.COACH, UserRole.STAFF)
  getBadge(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.getBadge(user.organizationId, id);
  }

  @Patch('badges/:id')
  @Roles(UserRole.ADMIN)
  updateBadge(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateBadgeDto,
  ) {
    return this.service.updateBadge(user.organizationId, id, dto);
  }

  @Delete('badges/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Roles(UserRole.ADMIN)
  async deleteBadge(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.service.deleteBadge(user.organizationId, id);
  }

  // Assign badge
  @Post('badges/assign')
  @Roles(UserRole.ADMIN, UserRole.COACH)
  assignBadge(
    @CurrentUser() user: User,
    @Body() dto: AssignBadgeDto,
  ) {
    return this.service.assignBadge(user.organizationId, dto);
  }

  @Get('badges/athletes/:athleteId')
  @Roles(UserRole.ADMIN, UserRole.COACH, UserRole.STAFF)
  getAthleteBadges(
    @CurrentUser() user: User,
    @Param('athleteId', ParseUUIDPipe) athleteId: string,
  ) {
    return this.service.getAthleteBadges(user.organizationId, athleteId);
  }

  // Performance
  @Post('performance/records')
  @Roles(UserRole.ADMIN, UserRole.COACH)
  createPerformanceRecord(
    @CurrentUser() user: User,
    @Body() dto: CreatePerformanceRecordDto,
  ) {
    return this.service.createPerformanceRecord(user.organizationId, dto);
  }

  @Get('performance/athletes/:athleteId/history')
  @Roles(UserRole.ADMIN, UserRole.COACH, UserRole.STAFF)
  getPerformanceHistory(
    @CurrentUser() user: User,
    @Param('athleteId', ParseUUIDPipe) athleteId: string,
    @Query() query: PerformanceHistoryQueryDto,
  ) {
    return this.service.getPerformanceHistory(
      user.organizationId,
      athleteId,
      query,
    );
  }

  @Get('performance/athletes/:athleteId/progress')
  @Roles(UserRole.ADMIN, UserRole.COACH, UserRole.STAFF)
  getProgress(
    @CurrentUser() user: User,
    @Param('athleteId', ParseUUIDPipe) athleteId: string,
    @Query() query: PerformanceProgressQueryDto,
  ) {
    return this.service.getProgressOverTime(
      user.organizationId,
      athleteId,
      query,
    );
  }
}

