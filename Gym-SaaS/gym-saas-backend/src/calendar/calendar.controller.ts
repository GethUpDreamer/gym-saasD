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
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { OrganizationPortal } from '../auth/decorators/portal-access.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OrganizationGuard } from '../auth/guards/organization.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { User } from '../users/entities/user.entity';
import { PermissionKeys } from '../rbac/constants/permission-keys';
import { Permissions } from '../rbac/decorators/permissions.decorator';
import { PermissionGuard } from '../rbac/guards/permission.guard';
import { CalendarService } from './calendar.service';
import { CreateCalendarEventDto } from './dto/create-calendar-event.dto';
import { UpdateCalendarEventDto } from './dto/update-calendar-event.dto';

@Controller('org/calendar')
@UseGuards(JwtAuthGuard, RolesGuard, OrganizationGuard, PermissionGuard)
@OrganizationPortal()
export class CalendarController {
  constructor(private readonly calendar: CalendarService) {}

  @Get('events')
  @Permissions(PermissionKeys.CALENDAR_VIEW)
  listEvents(@CurrentUser() user: User) {
    return this.calendar.findAllForUser(user);
  }

  @Get('events/:id')
  @Permissions(PermissionKeys.CALENDAR_VIEW)
  getOne(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.calendar.findOneForUser(user, id);
  }

  @Post('events')
  @Permissions(PermissionKeys.CALENDAR_MANAGE)
  create(@CurrentUser() user: User, @Body() dto: CreateCalendarEventDto) {
    return this.calendar.create(user.organizationId, user.id, dto);
  }

  @Patch('events/:id')
  @Permissions(PermissionKeys.CALENDAR_MANAGE)
  update(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCalendarEventDto,
  ) {
    return this.calendar.update(user, id, dto);
  }

  @Delete('events/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Permissions(PermissionKeys.CALENDAR_MANAGE)
  async remove(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.calendar.remove(user, id);
  }
}
