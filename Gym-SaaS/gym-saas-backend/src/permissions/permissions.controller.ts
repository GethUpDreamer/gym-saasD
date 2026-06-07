import { Controller, Get, UseGuards } from '@nestjs/common';
import { OrganizationPortal } from '../auth/decorators/portal-access.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { PermissionKeys } from '../rbac/constants/permission-keys';
import { Permissions } from '../rbac/decorators/permissions.decorator';
import { PermissionGuard } from '../rbac/guards/permission.guard';
import { PermissionsCatalogService } from './permissions.service';

@Controller('permissions')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionGuard)
@OrganizationPortal()
export class PermissionsController {
  constructor(private readonly permissions: PermissionsCatalogService) {}

  @Get()
  @Permissions(PermissionKeys.RBAC_READ)
  listAll() {
    return this.permissions.listAll();
  }
}
