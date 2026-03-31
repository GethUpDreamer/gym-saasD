import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { Athlete } from '../athletes/entities/athlete.entity';
import { Badge } from './entities/badge.entity';
import { AthleteBadge } from './entities/athlete-badge.entity';
import { PerformanceRecord } from './entities/performance-record.entity';
import { BadgesPerformanceController } from './badges-performance.controller';
import { BadgesPerformanceService } from './badges-performance.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Badge,
      AthleteBadge,
      PerformanceRecord,
      Athlete,
    ]),
    AuthModule,
  ],
  controllers: [BadgesPerformanceController],
  providers: [BadgesPerformanceService],
  exports: [BadgesPerformanceService],
})
export class BadgesPerformanceModule {}

