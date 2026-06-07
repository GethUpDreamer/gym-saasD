import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from '../rbac/entities/role.entity';

@Injectable()
export class RolesService {
  constructor(
    @InjectRepository(Role)
    private readonly roles: Repository<Role>,
  ) {}

  async listWithPermissions() {
    const roles = await this.roles.find({
      order: { name: 'ASC' },
      relations: {
        rolePermissions: {
          permission: true,
        },
      },
    });
    return roles.map((role) => ({
      roleId: role.id,
      roleName: role.name,
      permissions: [...new Set(role.rolePermissions.map((rp) => rp.permission.key))]
        .filter(Boolean)
        .sort(),
    }));
  }
}
