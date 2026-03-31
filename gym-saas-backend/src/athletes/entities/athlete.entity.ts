import { Column, Entity } from 'typeorm';
import { BaseEntityWithOrg } from '../../common/entities/base-entity-with-org.entity';
import { AthleteLevel } from '../enums/athlete-level.enum';
import { AthleteStatus } from '../enums/athlete-status.enum';
import { Gender } from '../enums/gender.enum';

/**
 * Gym member (tenant-scoped). Future modules can attach data via `id` + `organizationId`:
 * badges, performance metrics, subscriptions/memberships.
 */
@Entity('athletes')
export class Athlete extends BaseEntityWithOrg {
  @Column({ type: 'varchar', length: 120 })
  firstName: string;

  @Column({ type: 'varchar', length: 120 })
  lastName: string;

  @Column({ type: 'varchar', length: 320, nullable: true })
  email: string | null;

  @Column({ type: 'varchar', length: 32 })
  phone: string;

  @Column({ type: 'varchar', length: 512, nullable: true })
  profileImage: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  address: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  emergencyContactName: string | null;

  @Column({ type: 'varchar', length: 32, nullable: true })
  emergencyContactPhone: string | null;

  @Column({ type: 'date' })
  dateOfBirth: string;

  @Column({ type: 'enum', enum: Gender })
  gender: Gender;

  @Column({
    type: 'enum',
    enum: AthleteStatus,
    default: AthleteStatus.ACTIVE,
  })
  status: AthleteStatus;

  @Column({ type: 'date' })
  joinDate: string;

  @Column({ type: 'enum', enum: AthleteLevel })
  level: AthleteLevel;

  /** Discipline / program (e.g. fitness, boxing, MMA); free-form for gym-specific values. */
  @Column({ type: 'varchar', length: 64 })
  category: string;

  @Column({ type: 'text', nullable: true })
  medicalNotes: string | null;

  @Column({ type: 'numeric', precision: 5, scale: 2, nullable: true })
  heightCm: string | null;

  @Column({ type: 'numeric', precision: 5, scale: 2, nullable: true })
  weightKg: string | null;

  @Column({ type: 'varchar', length: 128, nullable: true })
  goal: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'text', nullable: true })
  injuries: string | null;

  @Column({ type: 'text', nullable: true })
  medicalConditions: string | null;
}
