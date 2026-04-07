import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Put,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { OrganizationPortal } from '../auth/decorators/portal-access.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OrganizationGuard } from '../auth/guards/organization.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { User } from '../users/entities/user.entity';
import { PermissionKeys } from './constants/permission-keys';
import { Permissions } from './decorators/permissions.decorator';
import { AttachRolePermissionsDto } from './dto/attach-role-permissions.dto';
import { SetUserRolesDto } from './dto/set-user-roles.dto';
import { PermissionGuard } from './guards/permission.guard';
import { RbacService } from './rbac.service';

@Controller('org/rbac')
@UseGuards(JwtAuthGuard, RolesGuard, OrganizationGuard, PermissionGuard)
@OrganizationPortal()
export class OrgRbacController {
  constructor(private readonly rbac: RbacService) {}

  @Get('me/effective-permissions')
  getMine(@CurrentUser() user: User) {
    return this.rbac.getEffectivePermissionsForUser(
      user.organizationId,
      user.id,
    );
  }

  @Get('roles')
  @Permissions(PermissionKeys.RBAC_READ)
  listRoles() {
    return this.rbac.listRoles();
  }

  @Get('permissions')
  @Permissions(PermissionKeys.RBAC_READ)
  listPermissions() {
    return this.rbac.listPermissions();
  }

  @Get('users/:userId/effective-permissions')
  @Permissions(PermissionKeys.RBAC_READ)
  getEffective(
    @CurrentUser() user: User,
    @Param('userId', ParseUUIDPipe) userId: string,
  ) {
    return this.rbac.getEffectivePermissionsForUser(
      user.organizationId,
      userId,
    );
  }

  @Put('users/:userId/roles')
  @Permissions(PermissionKeys.USERS_ASSIGN_ROLES)
  setUserRoles(
    @CurrentUser() user: User,
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() dto: SetUserRolesDto,
  ) {
    return this.rbac.setUserRoles(user.organizationId, userId, dto.roleIds);
  }

  /**
   * Lets operators extend a role with new permissions at runtime (e.g. new module).
   * Restricted to users who can assign roles.
   */
  @Put('roles/:roleId/permissions')
  @Permissions(PermissionKeys.USERS_ASSIGN_ROLES)
  setRolePermissions(
    @Param('roleId', ParseUUIDPipe) roleId: string,
    @Body() dto: AttachRolePermissionsDto,
  ) {
    return this.rbac.setRolePermissions(roleId, dto.permissionIds);
  }
}
