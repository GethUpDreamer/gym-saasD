import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { RbacModule } from '../rbac/rbac.module';
import { Permission } from '../rbac/entities/permission.entity';
import { PermissionsController } from './permissions.controller';
import { PermissionsCatalogService } from './permissions.service';

@Module({
  imports: [TypeOrmModule.forFeature([Permission]), AuthModule, RbacModule],
  controllers: [PermissionsController],
  providers: [PermissionsCatalogService],
})
export class PermissionModule {}
