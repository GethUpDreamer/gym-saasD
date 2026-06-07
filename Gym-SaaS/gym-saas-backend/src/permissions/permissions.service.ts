import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Permission } from '../rbac/entities/permission.entity';

@Injectable()
export class PermissionsCatalogService {
  constructor(
    @InjectRepository(Permission)
    private readonly permissions: Repository<Permission>,
  ) {}

  listAll() {
    return this.permissions.find({
      order: { key: 'ASC' },
      select: ['id', 'key', 'description'],
    });
  }
}
