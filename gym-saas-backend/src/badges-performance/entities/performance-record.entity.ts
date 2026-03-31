import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntityWithOrg } from '../../common/entities/base-entity-with-org.entity';
import { Athlete } from '../../athletes/entities/athlete.entity';

/**
 * One metric value snapshot for an athlete at a specific calendar day (UTC).
 * Future: ranking, leaderboards, automated badge assignment from patterns.
 */
@Entity('performance_records')
export class PerformanceRecord extends BaseEntityWithOrg {
  @ManyToOne(() => Athlete, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'athleteId' })
  athlete: Athlete;

  /** Metric key (e.g. weight, reps, time, score). */
  @Column({ type: 'varchar', length: 64 })
  metric: string;

  /** Numeric metric value (preferred for trends). */
  @Column({ type: 'double precision', nullable: true })
  valueNumber: number | null;

  /** Non-numeric metric value (e.g. "PR", "N/A", "Technique-A"). */
  @Column({ type: 'varchar', length: 255, nullable: true })
  valueText: string | null;

  /** Calendar day (UTC) of the metric snapshot. */
  @Column({ type: 'date' })
  date: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;
}

