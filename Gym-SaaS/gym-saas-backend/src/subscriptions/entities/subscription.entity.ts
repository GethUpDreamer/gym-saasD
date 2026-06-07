import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { BaseEntityWithOrg } from '../../common/entities/base-entity-with-org.entity';
import { Athlete } from '../../athletes/entities/athlete.entity';
import { SubscriptionStatus } from '../enums/subscription-status.enum';
import { SubscriptionServiceEntity } from './subscription-service.entity';

/**
 * Links a member to a plan. Future: partial renewals, proration, invoices, online billing.
 */
@Entity('subscriptions')
export class Subscription extends BaseEntityWithOrg {
  @ManyToOne(() => Athlete, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'athleteId' })
  athlete: Athlete;

  @OneToMany(() => SubscriptionServiceEntity, (ss) => ss.subscription, {
    cascade: false,
  })
  subscriptionServices: SubscriptionServiceEntity[];

  @Column({ type: 'date', nullable: true })
  startDate: string | null;

  /** Last calendar day the subscription is valid (inclusive). */
  @Column({ type: 'date', nullable: true })
  endDate: string | null;

  @Column({
    type: 'enum',
    enum: SubscriptionStatus,
    default: SubscriptionStatus.ACTIVE,
  })
  status: SubscriptionStatus;
}
