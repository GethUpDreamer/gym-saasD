import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { RbacModule } from '../rbac/rbac.module';
import { AthleteCategoriesController } from './athlete-categories.controller';
import { AthleteCategoriesService } from './athlete-categories.service';
import { OrgAthleteCategoryEntity } from './entities/org-athlete-category.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([OrgAthleteCategoryEntity]),
    AuthModule,
    RbacModule,
  ],
  controllers: [AthleteCategoriesController],
  providers: [AthleteCategoriesService],
  exports: [TypeOrmModule, AthleteCategoriesService],
})
export class AthleteCategoriesModule {}
