import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { Organization } from '../organizations/entities/organization.entity';
import { RbacModule } from '../rbac/rbac.module';
import { Role } from '../rbac/entities/role.entity';
import { UserRoleAssignment } from '../rbac/entities/user-role-assignment.entity';
import { User } from './entities/user.entity';
import { SystemUsersSeedService } from './system-users-seed.service';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      Role,
      UserRoleAssignment,
      Organization,
    ]),
    AuthModule,
    RbacModule,
  ],
  controllers: [UsersController],
  providers: [UsersService, SystemUsersSeedService],
  exports: [TypeOrmModule, UsersService],
})
export class UsersModule {}
