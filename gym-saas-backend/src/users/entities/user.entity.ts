import { Exclude } from 'class-transformer';
import { Column, Entity, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { Athlete } from '../../athletes/entities/athlete.entity';
import { BaseEntityWithOrg } from '../../common/entities/base-entity-with-org.entity';
import { UserRole } from '../enums/user-role.enum';

@Entity('users')
@Unique('UQ_users_organization_email', ['organizationId', 'email'])
export class User extends BaseEntityWithOrg {
  @Column({ type: 'varchar', length: 160, default: '' })
  name: string;

  @Column({ type: 'varchar', length: 320 })
  email: string;

  @Column({ type: 'varchar', length: 255, select: false })
  @Exclude()
  password: string;

  @Column({ type: 'enum', enum: UserRole, default: UserRole.STAFF })
  role: UserRole;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  /**
   * Optional link for ATHLETE portal users.
   * Future mobile app can authenticate a user and resolve their athlete profile quickly.
   */
  @Column({ type: 'uuid', nullable: true })
  athleteId: string | null;

  @ManyToOne(() => Athlete, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'athleteId' })
  athlete?: Athlete | null;
}
