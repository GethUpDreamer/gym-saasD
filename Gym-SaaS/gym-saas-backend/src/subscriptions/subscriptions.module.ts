import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { Athlete } from '../athletes/entities/athlete.entity';
import { Payment } from '../payments/entities/payment.entity';
import { ServiceEntity } from '../services/entities/service.entity';
import { Subscription } from './entities/subscription.entity';
import { SubscriptionServiceEntity } from './entities/subscription-service.entity';
import { SubscriptionsController } from './subscriptions.controller';
import { SubscriptionsService } from './subscriptions.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Subscription,
      SubscriptionServiceEntity,
      ServiceEntity,
      Athlete,
      Payment,
    ]),
    AuthModule,
  ],
  controllers: [SubscriptionsController],
  providers: [SubscriptionsService],
  exports: [TypeOrmModule, SubscriptionsService],
})
export class SubscriptionsModule {}
