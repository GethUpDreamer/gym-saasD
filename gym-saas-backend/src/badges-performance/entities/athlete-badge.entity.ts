import { Column, Entity, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseEntityWithOrg } from '../../common/entities/base-entity-with-org.entity';
import { Athlete } from '../../athletes/entities/athlete.entity';
import { Badge } from './badge.entity';

/**
 * Assignment of a badge to an athlete (member) for a specific organization.
 * One athlete can have a badge only once per org.
 */
@Entity('athlete_badges')
@Unique('UQ_athlete_badges_org_athlete_badge', [
  'organizationId',
  'athlete',
  'badge',
])
export class AthleteBadge extends BaseEntityWithOrg {
  @ManyToOne(() => Athlete, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'athleteId' })
  athlete: Athlete;

  @ManyToOne(() => Badge, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'badgeId' })
  badge: Badge;

  @Column({ type: 'timestamptz' })
  assignedAt: Date;
}
