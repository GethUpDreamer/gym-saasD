import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { User } from '../users/entities/user.entity';
import { Permission } from './entities/permission.entity';
import { Role } from './entities/role.entity';
import { RolePermission } from './entities/role-permission.entity';
import { UserRoleAssignment } from './entities/user-role-assignment.entity';
import { PermissionGuard } from './guards/permission.guard';
import { OrgRbacController } from './org-rbac.controller';
import { PermissionsService } from './permissions.service';
import { RbacSeedService } from './rbac-seed.service';
import { RbacService } from './rbac.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Permission,
      Role,
      RolePermission,
      UserRoleAssignment,
      User,
    ]),
    AuthModule,
  ],
  controllers: [OrgRbacController],
  providers: [
    PermissionsService,
    PermissionGuard,
    RbacService,
    RbacSeedService,
  ],
  exports: [PermissionsService, PermissionGuard, RbacService, TypeOrmModule],
})
export class RbacModule {}
