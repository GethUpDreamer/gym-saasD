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
import { PermissionKeys } from '../rbac/constants/permission-keys';
import {
  Permissions,
  PermissionsAny,
} from '../rbac/decorators/permissions.decorator';
import { PermissionGuard } from '../rbac/guards/permission.guard';
import { User } from '../users/entities/user.entity';
import { UserRole } from '../users/enums/user-role.enum';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { ListPaymentsQueryDto } from './dto/list-payments-query.dto';
import { UpdatePaymentNextDateDto } from './dto/update-payment-next-date.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { PaymentsService } from './payments.service';

@Controller('payments')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionGuard)
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.COACH)
  @Permissions(PermissionKeys.PAYMENT_MANAGE)
  create(@CurrentUser() user: User, @Body() dto: CreatePaymentDto) {
    return this.paymentsService.create(user.organizationId, dto);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.COACH, UserRole.STAFF)
  @PermissionsAny(
    PermissionKeys.PAYMENT_VIEW_SCHEDULE,
    PermissionKeys.PAYMENT_MANAGE,
  )
  findAll(@CurrentUser() user: User, @Query() query: ListPaymentsQueryDto) {
    return this.paymentsService.findAll(
      user.organizationId,
      query.athleteId,
    );
  }

  @Get(':athleteId')
  @Roles(UserRole.ADMIN, UserRole.COACH, UserRole.STAFF)
  @PermissionsAny(
    PermissionKeys.PAYMENT_VIEW_SCHEDULE,
    PermissionKeys.PAYMENT_MANAGE,
  )
  findHistoryForAthlete(
    @CurrentUser() user: User,
    @Param('athleteId', ParseUUIDPipe) athleteId: string,
  ) {
    return this.paymentsService.findAll(user.organizationId, athleteId);
  }

  @Patch(':id/next-payment-date')
  @Roles(UserRole.ADMIN, UserRole.COACH)
  @PermissionsAny(
    PermissionKeys.PAYMENT_EDIT_NEXT_PAYMENT,
    PermissionKeys.PAYMENT_MANAGE,
  )
  updateNextPaymentDate(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePaymentNextDateDto,
  ) {
    return this.paymentsService.updateNextPaymentDate(
      user.organizationId,
      id,
      dto.endDate,
    );
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.COACH)
  @Permissions(PermissionKeys.PAYMENT_MANAGE)
  update(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePaymentDto,
  ) {
    return this.paymentsService.update(user.organizationId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Roles(UserRole.ADMIN, UserRole.COACH)
  @Permissions(PermissionKeys.PAYMENT_MANAGE)
  async remove(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.paymentsService.remove(user.organizationId, id);
  }
}
