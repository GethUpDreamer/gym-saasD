import {
  Body,
  Controller,
  Get,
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
import { AttendanceService } from './attendance.service';
import { AttendanceHistoryQueryDto } from './dto/attendance-history-query.dto';
import { CheckInDto } from './dto/check-in.dto';
import { CheckOutDto } from './dto/check-out.dto';

@Controller('attendance')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Post('check-in')
  @Roles(UserRole.ADMIN, UserRole.COACH, UserRole.STAFF)
  checkIn(@CurrentUser() user: User, @Body() dto: CheckInDto) {
    return this.attendanceService.checkIn(user.organizationId, dto);
  }

  @Get('today')
  @Roles(UserRole.ADMIN, UserRole.COACH, UserRole.STAFF)
  findToday(@CurrentUser() user: User) {
    return this.attendanceService.findToday(user.organizationId);
  }

  @Get('athletes/:athleteId/history')
  @Roles(UserRole.ADMIN, UserRole.COACH, UserRole.STAFF)
  findHistory(
    @CurrentUser() user: User,
    @Param('athleteId', ParseUUIDPipe) athleteId: string,
    @Query() query: AttendanceHistoryQueryDto,
  ) {
    return this.attendanceService.findHistoryForAthlete(
      user.organizationId,
      athleteId,
      query.from,
      query.to,
    );
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.COACH, UserRole.STAFF)
  findOne(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.attendanceService.findOne(user.organizationId, id);
  }

  @Patch(':id/check-out')
  @Roles(UserRole.ADMIN, UserRole.COACH, UserRole.STAFF)
  checkOut(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CheckOutDto,
  ) {
    return this.attendanceService.checkOut(user.organizationId, id, dto);
  }
}
