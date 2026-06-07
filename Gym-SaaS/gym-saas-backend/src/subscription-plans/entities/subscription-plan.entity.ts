import { Column, Entity } from 'typeorm';
import { BaseEntityWithOrg } from '../../common/entities/base-entity-with-org.entity';

@Entity('subscription_plans')
export class SubscriptionPlan extends BaseEntityWithOrg {
  @Column({ type: 'varchar', length: 128 })
  name: string;

  @Column({ type: 'int' })
  durationInDays: number;

  /** Amount in minor units (e.g. cents) to avoid floating-point issues. */
  @Column({ type: 'int' })
  priceCents: number;

  @Column({ type: 'char', length: 3, default: 'USD' })
  currency: string;
}
