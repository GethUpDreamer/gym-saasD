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
import { CreateSubscriptionDto } from './dto/create-subscription.dto';
import { ListSubscriptionsQueryDto } from './dto/list-subscriptions-query.dto';
import { UpdateSubscriptionDto } from './dto/update-subscription.dto';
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
  findAll(
    @CurrentUser() user: User,
    @Query() query: ListSubscriptionsQueryDto,
  ) {
    return this.subscriptionsService.findAll(
      user.organizationId,
      query.athleteId,
    );
  }

  @Get('athletes/:athleteId/active')
  @Roles(UserRole.ADMIN, UserRole.COACH, UserRole.STAFF)
  findActiveForAthlete(
    @CurrentUser() user: User,
    @Param('athleteId', ParseUUIDPipe) athleteId: string,
  ) {
    return this.subscriptionsService.findActiveForAthlete(
      user.organizationId,
      athleteId,
    );
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.COACH, UserRole.STAFF)
  findOne(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.subscriptionsService.findOne(user.organizationId, id);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.COACH)
  update(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSubscriptionDto,
  ) {
    return this.subscriptionsService.update(user.organizationId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Roles(UserRole.ADMIN, UserRole.COACH)
  async remove(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.subscriptionsService.remove(user.organizationId, id);
  }
}
