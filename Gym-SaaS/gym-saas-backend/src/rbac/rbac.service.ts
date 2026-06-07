import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { Permission } from './entities/permission.entity';
import { Role } from './entities/role.entity';
import { RolePermission } from './entities/role-permission.entity';
import { UserRoleAssignment } from './entities/user-role-assignment.entity';
import { PermissionsService } from './permissions.service';

@Injectable()
export class RbacService {
  constructor(
    @InjectRepository(Role)
    private readonly roles: Repository<Role>,
    @InjectRepository(Permission)
    private readonly permissions: Repository<Permission>,
    @InjectRepository(UserRoleAssignment)
    private readonly userRoleAssignments: Repository<UserRoleAssignment>,
    @InjectRepository(RolePermission)
    private readonly rolePermissions: Repository<RolePermission>,
    @InjectRepository(User)
    private readonly users: Repository<User>,
    private readonly permissionsService: PermissionsService,
  ) {}

  listRoles(): Promise<Role[]> {
    return this.roles.find({ order: { name: 'ASC' } });
  }

  listPermissions(): Promise<Permission[]> {
    return this.permissions.find({ order: { key: 'ASC' } });
  }

  async getEffectivePermissionsForUser(
    organizationId: string,
    userId: string,
  ): Promise<{ keys: string[] }> {
    const user = await this.users.findOne({
      where: { id: userId, organizationId },
    });
    if (!user) {
      throw new NotFoundException(`User ${userId} not found`);
    }
    const keys = await this.permissionsService.getPermissionKeysForUser(user);
    return { keys: [...keys].sort() };
  }

  async setUserRoles(
    organizationId: string,
    userId: string,
    roleIds: string[],
  ): Promise<{ userId: string; roleIds: string[] }> {
    const user = await this.users.findOne({
      where: { id: userId, organizationId },
    });
    if (!user) {
      throw new NotFoundException(`User ${userId} not found`);
    }

    const distinct = [...new Set(roleIds)];
    const found = await this.roles.find({ where: { id: In(distinct) } });
    if (found.length !== distinct.length) {
      throw new BadRequestException('One or more role ids are invalid');
    }

    await this.userRoleAssignments.delete({ userId });
    if (distinct.length) {
      await this.userRoleAssignments.insert(
        distinct.map((roleId) => ({ userId, roleId })),
      );
    }
    this.permissionsService.invalidateUser(userId);
    return { userId, roleIds: distinct };
  }

  async setRolePermissions(
    roleId: string,
    permissionIds: string[],
  ): Promise<{ roleId: string; permissionIds: string[] }> {
    const role = await this.roles.findOne({ where: { id: roleId } });
    if (!role) {
      throw new NotFoundException(`Role ${roleId} not found`);
    }
    const distinct = [...new Set(permissionIds)];
    const perms = await this.permissions.find({
      where: { id: In(distinct) },
    });
    if (perms.length !== distinct.length) {
      throw new BadRequestException('One or more permission ids are invalid');
    }

    await this.rolePermissions.delete({ roleId });
    if (distinct.length) {
      await this.rolePermissions.insert(
        distinct.map((permissionId) => ({ roleId, permissionId })),
      );
    }
    await this.invalidateAllUsersWithRole(roleId);
    return { roleId, permissionIds: distinct };
  }

  private async invalidateAllUsersWithRole(roleId: string): Promise<void> {
    const assignments = await this.userRoleAssignments.find({
      where: { roleId },
      select: ['userId'],
    });
    for (const a of assignments) {
      this.permissionsService.invalidateUser(a.userId);
    }
  }
}
