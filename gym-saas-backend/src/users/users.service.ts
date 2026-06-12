import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Brackets, In, Not, Repository } from 'typeorm';
import { NotificationService } from '../notifications/notification.service';
import { PermissionsService } from '../rbac/permissions.service';
import { RbacService } from '../rbac/rbac.service';
import { Role } from '../rbac/entities/role.entity';
import { UserRoleAssignment } from '../rbac/entities/user-role-assignment.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { ListUsersQueryDto } from './dto/list-users-query.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { User } from './entities/user.entity';
import { UserRole } from './enums/user-role.enum';

@Injectable()
export class UsersService {
  private readonly bcryptRounds: number;

  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
    @InjectRepository(Role)
    private readonly roles: Repository<Role>,
    @InjectRepository(UserRoleAssignment)
    private readonly userRoleAssignments: Repository<UserRoleAssignment>,
    config: ConfigService,
    private readonly notifications: NotificationService,
    private readonly rbac: RbacService,
    private readonly permissions: PermissionsService,
  ) {
    const rounds = Number(config.get('BCRYPT_ROUNDS'));
    this.bcryptRounds = Number.isFinite(rounds) && rounds >= 4 ? rounds : 10;
  }

  async create(organizationId: string, dto: CreateUserDto): Promise<User> {
    const email = dto.email.trim().toLowerCase();
    const taken = await this.users.exists({
      where: { organizationId, email },
    });
    if (taken) {
      throw new ConflictException(
        `User with email "${email}" already exists in this organization`,
      );
    }
    const password = await bcrypt.hash(dto.password, this.bcryptRounds);
    const roleIds = [...new Set(dto.roles ?? [])];
    const roleNames = await this.resolveRoleNames(roleIds);
    const user = this.users.create({
      organizationId,
      name: dto.name.trim(),
      email,
      password,
      role: this.toLegacyRole(roleNames),
      isActive: true,
      athleteId: null,
    });
    const saved = await this.users.save(user);
    if (roleIds.length) {
      await this.rbac.setUserRoles(organizationId, saved.id, roleIds);
    }
    void this.notifications.sendWelcomeEmail(saved);
    return this.findOne(organizationId, saved.id);
  }

  async findAll(organizationId: string, query: ListUsersQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const offset = (page - 1) * limit;
    const search = query.search?.trim();

    const qb = this.users
      .createQueryBuilder('user')
      .leftJoin(UserRoleAssignment, 'ur', 'ur.userId = user.id')
      .leftJoin(Role, 'role', 'role.id = ur.roleId')
      .where('user.organizationId = :organizationId', { organizationId })
      .andWhere('user.role != :superAdminRole', {
        superAdminRole: UserRole.SUPER_ADMIN,
      });

    if (search) {
      qb.andWhere(
        new Brackets((sub) => {
          sub
            .where('LOWER(user.name) LIKE :q', { q: `%${search.toLowerCase()}%` })
            .orWhere('LOWER(user.email) LIKE :q', {
              q: `%${search.toLowerCase()}%`,
            });
        }),
      );
    }

    const rows = await qb
      .select([
        'user.id AS id',
        'user.name AS name',
        'user.email AS email',
        'user.isActive AS "isActive"',
        'user.createdAt AS "createdAt"',
        "COALESCE(array_agg(DISTINCT role.name) FILTER (WHERE role.name IS NOT NULL), '{}') AS roles",
      ])
      .groupBy('user.id')
      .orderBy('user.createdAt', 'DESC')
      .offset(offset)
      .limit(limit)
      .getRawMany<{
        id: string;
        name: string;
        email: string;
        isActive: boolean;
        createdAt: Date;
        roles: string[];
      }>();

    const countQb = this.users
      .createQueryBuilder('user')
      .where('user.organizationId = :organizationId', { organizationId })
      .andWhere('user.role != :superAdminRole', {
        superAdminRole: UserRole.SUPER_ADMIN,
      });
    if (search) {
      countQb.andWhere(
        new Brackets((sub) => {
          sub
            .where('LOWER(user.name) LIKE :q', { q: `%${search.toLowerCase()}%` })
            .orWhere('LOWER(user.email) LIKE :q', {
              q: `%${search.toLowerCase()}%`,
            });
        }),
      );
    }
    const total = await countQb.getCount();
    return {
      items: rows.map((row) => ({
        id: row.id,
        name: row.name,
        email: row.email,
        roles: row.roles ?? [],
        status: row.isActive ? 'active' : 'inactive',
        createdAt: row.createdAt,
      })),
      page,
      limit,
      total,
    };
  }

  async findOne(organizationId: string, id: string): Promise<User> {
    const user = await this.users.findOne({
      where: {
        id,
        organizationId,
        role: Not(UserRole.SUPER_ADMIN),
      },
    });
    if (!user) {
      throw new NotFoundException(`User ${id} not found`);
    }
    return user;
  }

  async update(
    organizationId: string,
    id: string,
    dto: UpdateUserDto,
  ): Promise<User> {
    const user = await this.findOne(organizationId, id);
    let needsRoleSync = false;
    let nextRoleNames: string[] | null = null;

    if (dto.name !== undefined) {
      user.name = dto.name.trim();
    }
    if (dto.email !== undefined) {
      const email = dto.email.trim().toLowerCase();
      if (email !== user.email) {
        const taken = await this.users.exists({
          where: { organizationId, email },
        });
        if (taken) {
          throw new ConflictException(
            `User with email "${email}" already exists in this organization`,
          );
        }
        user.email = email;
      }
    }
    if (dto.status !== undefined) {
      user.isActive = dto.status === 'active';
    }
    if (dto.roles !== undefined) {
      const roleIds = [...new Set(dto.roles)];
      nextRoleNames = await this.resolveRoleNames(roleIds);
      user.role = this.toLegacyRole(nextRoleNames);
      await this.rbac.setUserRoles(organizationId, id, roleIds);
      needsRoleSync = true;
    }
    const saved = await this.users.save(user);
    if (!needsRoleSync) {
      this.permissions.invalidateUser(saved.id);
    }
    return this.findOne(organizationId, saved.id);
  }

  async remove(organizationId: string, id: string): Promise<void> {
    const user = await this.findOne(organizationId, id);
    user.isActive = false;
    await this.users.save(user);
  }

  private async resolveRoleNames(roleIds: string[]): Promise<string[]> {
    if (!roleIds.length) return [];
    const roles = await this.roles.find({ where: { id: In(roleIds) } });
    if (roles.length !== roleIds.length) {
      throw new BadRequestException('One or more role ids are invalid');
    }
    return roles.map((r) => r.name);
  }

  private toLegacyRole(roleNames: string[]): UserRole {
    if (roleNames.includes(UserRole.ADMIN)) return UserRole.ADMIN;
    if (roleNames.includes(UserRole.COACH)) return UserRole.COACH;
    if (roleNames.includes(UserRole.STAFF)) return UserRole.STAFF;
    return UserRole.STAFF;
  }
}
