import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { Subscription } from '../subscriptions/entities/subscription.entity';
import { Athlete } from './entities/athlete.entity';
import { AthletesController } from './athletes.controller';
import { AthletesService } from './athletes.service';

/**
 * Members roster. Planned additions: badges, performance tracking, subscriptions
 * as separate feature modules keyed by athlete id + organizationId.
 */
@Module({
  imports: [TypeOrmModule.forFeature([Athlete, Subscription]), AuthModule],
  controllers: [AthletesController],
  providers: [AthletesService],
  exports: [TypeOrmModule, AthletesService],
})
export class AthletesModule {}
