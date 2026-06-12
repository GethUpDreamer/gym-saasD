import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { UserRole as LegacyUserRole } from '../users/enums/user-role.enum';
import {
  ALL_PERMISSION_KEYS,
  PermissionKeys,
} from './constants/permission-keys';
import { UserRoleAssignment } from './entities/user-role-assignment.entity';

interface CacheEntry {
  keys: Set<string>;
  expiresAt: number;
}

@Injectable()
export class PermissionsService {
  private readonly cache = new Map<string, CacheEntry>();
  private readonly ttlMs: number;

  constructor(
    @InjectRepository(UserRoleAssignment)
    private readonly userRoles: Repository<UserRoleAssignment>,
  ) {
    this.ttlMs = Math.max(
      5_000,
      Number(process.env.RBAC_PERMISSION_CACHE_TTL_MS || 60_000),
    );
  }

  invalidateUser(userId: string): void {
    this.cache.delete(userId);
  }

  /**
   * Effective permission keys for authorization. SUPER_ADMIN gets full set.
   * Users with no role assignments fall back to legacy `user.role` mapping.
   */
  async getPermissionKeysForUser(user: User): Promise<Set<string>> {
    if (user.role === LegacyUserRole.SUPER_ADMIN) {
      return new Set(ALL_PERMISSION_KEYS);
    }

    const cached = this.cache.get(user.id);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.keys;
    }

    const fromAssignments = await this.loadKeysFromAssignments(user.id);
    const keys =
      fromAssignments.size > 0
        ? fromAssignments
        : this.legacyRolePermissions(user.role);

    this.cache.set(user.id, {
      keys,
      expiresAt: Date.now() + this.ttlMs,
    });
    return keys;
  }

  async userHasAllPermissions(
    user: User,
    required: string[],
  ): Promise<boolean> {
    if (!required.length) return true;
    const keys = await this.getPermissionKeysForUser(user);
    return required.every((k) => keys.has(k));
  }

  async userHasAnyPermission(
    user: User,
    required: string[],
  ): Promise<boolean> {
    if (!required.length) return true;
    const keys = await this.getPermissionKeysForUser(user);
    return required.some((k) => keys.has(k));
  }

  private async loadKeysFromAssignments(userId: string): Promise<Set<string>> {
    const rows = await this.userRoles.find({
      where: { userId },
      relations: {
        role: {
          rolePermissions: {
            permission: true,
          },
        },
      },
    });

    const keys = new Set<string>();
    for (const ur of rows) {
      for (const rp of ur.role?.rolePermissions ?? []) {
        if (rp.permission?.key) keys.add(rp.permission.key);
      }
    }
    return keys;
  }

  private legacyRolePermissions(role: LegacyUserRole): Set<string> {
    switch (role) {
      case LegacyUserRole.ADMIN:
        return new Set(ALL_PERMISSION_KEYS);
      case LegacyUserRole.COACH:
        return new Set([
          PermissionKeys.RBAC_READ,
          PermissionKeys.CALENDAR_VIEW,
          PermissionKeys.CALENDAR_MANAGE,
          PermissionKeys.ATHLETE_VIEW,
          PermissionKeys.ATHLETE_EDIT,
          PermissionKeys.ATTENDANCE_CHECKIN,
          PermissionKeys.PAYMENT_MANAGE,
          PermissionKeys.PAYMENT_VIEW_SCHEDULE,
          PermissionKeys.PAYMENT_EDIT_NEXT_PAYMENT,
        ]);
      case LegacyUserRole.STAFF:
        return new Set([
          PermissionKeys.RBAC_READ,
          PermissionKeys.CALENDAR_VIEW,
          PermissionKeys.ATHLETE_VIEW,
          PermissionKeys.ATTENDANCE_CHECKIN,
          PermissionKeys.PAYMENT_VIEW_SCHEDULE,
        ]);
      default:
        return new Set<string>();
    }
  }
}
