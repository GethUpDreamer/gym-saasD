import { Controller, Get, UseGuards } from '@nestjs/common';
import { OrganizationPortal } from '../auth/decorators/portal-access.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { PermissionKeys } from '../rbac/constants/permission-keys';
import { Permissions } from '../rbac/decorators/permissions.decorator';
import { PermissionGuard } from '../rbac/guards/permission.guard';
import { RolesService } from './roles.service';

@Controller('roles')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionGuard)
@OrganizationPortal()
export class RolesController {
  constructor(private readonly roles: RolesService) {}

  @Get()
  @Permissions(PermissionKeys.RBAC_READ)
  list() {
    return this.roles.listWithPermissions();
  }
}
