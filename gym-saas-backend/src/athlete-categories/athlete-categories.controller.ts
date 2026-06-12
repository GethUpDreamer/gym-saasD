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
import { Permissions } from '../rbac/decorators/permissions.decorator';
import { PermissionGuard } from '../rbac/guards/permission.guard';
import { User } from '../users/entities/user.entity';
import { UserRole } from '../users/enums/user-role.enum';
import { AthleteCategoriesService } from './athlete-categories.service';
import { CreateOrgAthleteCategoryDto } from './dto/create-org-athlete-category.dto';
import { UpdateOrgAthleteCategoryDto } from './dto/update-org-athlete-category.dto';

@Controller('athlete-categories')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionGuard)
export class AthleteCategoriesController {
  constructor(private readonly athleteCategories: AthleteCategoriesService) {}

  @Get()
  @Roles(UserRole.ADMIN, UserRole.COACH, UserRole.STAFF)
  list(
    @CurrentUser() user: User,
    @Query('activeOnly') activeOnly?: string,
  ) {
    return this.athleteCategories.findAll(
      user.organizationId,
      activeOnly === 'true',
    );
  }

  @Post()
  @Roles(UserRole.ADMIN, UserRole.COACH)
  @Permissions(PermissionKeys.SETTINGS_MANAGE)
  create(@CurrentUser() user: User, @Body() dto: CreateOrgAthleteCategoryDto) {
    return this.athleteCategories.create(user.organizationId, dto);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.COACH)
  @Permissions(PermissionKeys.SETTINGS_MANAGE)
  update(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateOrgAthleteCategoryDto,
  ) {
    return this.athleteCategories.update(user.organizationId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Roles(UserRole.ADMIN, UserRole.COACH)
  @Permissions(PermissionKeys.SETTINGS_MANAGE)
  async remove(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.athleteCategories.remove(user.organizationId, id);
  }
}
