import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { RbacModule } from '../rbac/rbac.module';
import { ServiceEntity } from './entities/service.entity';
import { ServicesCatalogController } from './services.controller';
import { ServicesCatalogService } from './services.service';

@Module({
  imports: [TypeOrmModule.forFeature([ServiceEntity]), AuthModule, RbacModule],
  controllers: [ServicesCatalogController],
  providers: [ServicesCatalogService],
  exports: [TypeOrmModule, ServicesCatalogService],
})
export class ServicesCatalogModule {}
