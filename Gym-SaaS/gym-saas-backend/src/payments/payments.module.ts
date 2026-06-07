import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { RbacModule } from '../rbac/rbac.module';
import { Athlete } from '../athletes/entities/athlete.entity';
import { Subscription } from '../subscriptions/entities/subscription.entity';
import { SubscriptionServiceEntity } from '../subscriptions/entities/subscription-service.entity';
import { Payment } from './entities/payment.entity';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';

/**
 * Future: partial payment allocation, invoice entities, Stripe/webhook controllers.
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([Payment, Subscription, SubscriptionServiceEntity, Athlete]),
    AuthModule,
    RbacModule,
  ],
  controllers: [PaymentsController],
  providers: [PaymentsService],
  exports: [TypeOrmModule, PaymentsService],
})
export class PaymentsModule {}
