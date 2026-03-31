import { Column, Entity, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseEntityWithOrg } from '../../common/entities/base-entity-with-org.entity';
import { Athlete } from '../../athletes/entities/athlete.entity';

/**
 * Daily check-in record. Future: QR token verification, biometric device ids, kiosk sources.
 */
@Entity('attendances')
@Unique('UQ_attendance_org_athlete_date', [
  'organizationId',
  'athlete',
  'date',
])
export class Attendance extends BaseEntityWithOrg {
  @ManyToOne(() => Athlete, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'athleteId' })
  athlete: Athlete;

  @Column({ type: 'timestamptz' })
  checkInTime: Date;

  @Column({ type: 'timestamptz', nullable: true })
  checkOutTime: Date | null;

  /** Calendar day (UTC) this visit counts toward; one check-in per member per day. */
  @Column({ type: 'date' })
  date: string;
}
