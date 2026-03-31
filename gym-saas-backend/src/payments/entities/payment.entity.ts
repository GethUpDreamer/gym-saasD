import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntityWithOrg } from '../../common/entities/base-entity-with-org.entity';
import { Athlete } from '../../athletes/entities/athlete.entity';
import { Subscription } from '../../subscriptions/entities/subscription.entity';
import { PaymentMethod } from '../enums/payment-method.enum';
import { PaymentStatus } from '../enums/payment-status.enum';

/**
 * Records money against a subscription. Future: partial payments, invoice lines, PSP webhooks.
 */
@Entity('payments')
export class Payment extends BaseEntityWithOrg {
  @ManyToOne(() => Athlete, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'athleteId' })
  athlete: Athlete;

  @ManyToOne(() => Subscription, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'subscriptionId' })
  subscription: Subscription;

  @Column({ type: 'int' })
  amountCents: number;

  @Column({ type: 'date' })
  paymentDate: string;

  @Column({ type: 'enum', enum: PaymentMethod })
  method: PaymentMethod;

  @Column({
    type: 'enum',
    enum: PaymentStatus,
    default: PaymentStatus.PAID,
  })
  status: PaymentStatus;
}
