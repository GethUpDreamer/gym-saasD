import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntityWithOrg } from '../../common/entities/base-entity-with-org.entity';
import { Athlete } from '../../athletes/entities/athlete.entity';
import { SubscriptionPlan } from '../../subscription-plans/entities/subscription-plan.entity';
import { SubscriptionStatus } from '../enums/subscription-status.enum';

/**
 * Links a member to a plan. Future: partial renewals, proration, invoices, online billing.
 */
@Entity('subscriptions')
export class Subscription extends BaseEntityWithOrg {
  @ManyToOne(() => Athlete, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'athleteId' })
  athlete: Athlete;

  @ManyToOne(() => SubscriptionPlan, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'planId' })
  plan: SubscriptionPlan;

  @Column({ type: 'date' })
  startDate: string;

  /** Last calendar day the subscription is valid (inclusive). */
  @Column({ type: 'date' })
  endDate: string;

  @Column({
    type: 'enum',
    enum: SubscriptionStatus,
    default: SubscriptionStatus.ACTIVE,
  })
  status: SubscriptionStatus;
}
