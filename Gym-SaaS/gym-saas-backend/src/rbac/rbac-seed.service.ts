import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  ALL_PERMISSION_KEYS,
  PermissionKeys,
} from './constants/permission-keys';
import { Permission } from './entities/permission.entity';
import { Role } from './entities/role.entity';
import { RolePermission } from './entities/role-permission.entity';

const PERMISSION_META: Record<string, string> = {
  [PermissionKeys.RBAC_READ]: 'View roles, permissions, and effective access',
  [PermissionKeys.SETTINGS_MANAGE]: 'Manage tenant settings and service catalog',
  [PermissionKeys.USER_MANAGE]: 'Manage organization users and role assignment',
  [PermissionKeys.CALENDAR_VIEW]: 'View calendar and events',
  [PermissionKeys.CALENDAR_VIEW_ALL]:
    'View all users’ calendar events in the organization',
  [PermissionKeys.CALENDAR_MANAGE]:
    'Create, update, and delete calendar events',
  [PermissionKeys.ATHLETE_VIEW]: 'View athletes',
  [PermissionKeys.ATHLETE_EDIT]: 'Create and update athletes',
  [PermissionKeys.ATTENDANCE_CHECKIN]: 'Record attendance / check-in',
  [PermissionKeys.PAYMENT_MANAGE]: 'Manage payments',
  [PermissionKeys.PAYMENT_VIEW_SCHEDULE]: 'View payment schedule and next payment dates',
  [PermissionKeys.PAYMENT_EDIT_NEXT_PAYMENT]: 'Edit next payment date on a payment',
  [PermissionKeys.USERS_ASSIGN_ROLES]: 'Assign RBAC roles to users',
};

const ROLE_DEFAULTS: Record<string, string[]> = {
  ADMIN: [...ALL_PERMISSION_KEYS],
  COACH: [
    PermissionKeys.RBAC_READ,
    PermissionKeys.CALENDAR_VIEW,
    PermissionKeys.CALENDAR_MANAGE,
    PermissionKeys.ATHLETE_VIEW,
    PermissionKeys.ATHLETE_EDIT,
    PermissionKeys.ATTENDANCE_CHECKIN,
    PermissionKeys.PAYMENT_MANAGE,
    PermissionKeys.PAYMENT_VIEW_SCHEDULE,
    PermissionKeys.PAYMENT_EDIT_NEXT_PAYMENT,
  ],
  STAFF: [
    PermissionKeys.RBAC_READ,
    PermissionKeys.CALENDAR_VIEW,
    PermissionKeys.ATHLETE_VIEW,
    PermissionKeys.ATTENDANCE_CHECKIN,
    PermissionKeys.PAYMENT_VIEW_SCHEDULE,
  ],
};

@Injectable()
export class RbacSeedService implements OnModuleInit {
  private readonly logger = new Logger(RbacSeedService.name);

  constructor(
    private readonly config: ConfigService,
    @InjectRepository(Permission)
    private readonly permissions: Repository<Permission>,
    @InjectRepository(Role)
    private readonly roles: Repository<Role>,
    @InjectRepository(RolePermission)
    private readonly rolePermissions: Repository<RolePermission>,
  ) {}

  async onModuleInit(): Promise<void> {
    const enabled = this.config.get<string>('RBAC_SEED_ON_BOOT', 'true');
    if (enabled === 'false') {
      return;
    }
    try {
      await this.seed();
    } catch (e) {
      this.logger.warn(
        `RBAC seed skipped or failed: ${e instanceof Error ? e.message : e}`,
      );
    }
  }

  async seed(): Promise<void> {
    for (const key of ALL_PERMISSION_KEYS) {
      await this.permissions.upsert(
        {
          key,
          description: PERMISSION_META[key] ?? key,
        },
        { conflictPaths: ['key'] },
      );
    }

    const permByKey = new Map(
      (await this.permissions.find()).map((p) => [p.key, p]),
    );

    for (const name of Object.keys(ROLE_DEFAULTS)) {
      await this.roles.upsert({ name }, { conflictPaths: ['name'] });
    }

    const roleByName = new Map(
      (await this.roles.find()).map((r) => [r.name, r]),
    );

    for (const [roleName, keys] of Object.entries(ROLE_DEFAULTS)) {
      const role = roleByName.get(roleName);
      if (!role) continue;

      await this.rolePermissions.delete({ roleId: role.id });
      const rows = keys
        .map((k) => permByKey.get(k))
        .filter((p): p is Permission => !!p)
        .map((p) => ({ roleId: role.id, permissionId: p.id }));
      if (rows.length) {
        await this.rolePermissions.insert(rows);
      }
    }

    this.logger.log('RBAC permissions and default role mappings seeded');
  }
}
