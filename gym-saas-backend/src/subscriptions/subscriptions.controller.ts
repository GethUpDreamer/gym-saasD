import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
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
import { CreateSubscriptionDto } from './dto/create-subscription.dto';
import { ListSubscriptionsQueryDto } from './dto/list-subscriptions-query.dto';
import { SubscriptionsService } from './subscriptions.service';

@Controller('subscriptions')
@UseGuards(JwtAuthGuard, RolesGuard)
export class SubscriptionsController {
  constructor(private readonly subscriptionsService: SubscriptionsService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.COACH)
  create(@CurrentUser() user: User, @Body() dto: CreateSubscriptionDto) {
    return this.subscriptionsService.create(user.organizationId, dto);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.COACH, UserRole.STAFF)
  findAll(@CurrentUser() user: User, @Query() query: ListSubscriptionsQueryDto) {
    if (query.athleteId) {
      return this.subscriptionsService.findByAthlete(
        user.organizationId,
        query.athleteId,
      );
    }
    return this.subscriptionsService.findAll(user.organizationId);
  }

  @Get('athletes/:athleteId')
  @Roles(UserRole.ADMIN, UserRole.COACH, UserRole.STAFF)
  findByAthlete(
    @CurrentUser() user: User,
    @Param('athleteId', ParseUUIDPipe) athleteId: string,
  ) {
    return this.subscriptionsService.findByAthlete(user.organizationId, athleteId);
  }

  @Get(':athleteId')
  @Roles(UserRole.ADMIN, UserRole.COACH, UserRole.STAFF)
  findByAthleteLegacy(
    @CurrentUser() user: User,
    @Param('athleteId', ParseUUIDPipe) athleteId: string,
  ) {
    return this.subscriptionsService.findByAthlete(user.organizationId, athleteId);
  }
}
