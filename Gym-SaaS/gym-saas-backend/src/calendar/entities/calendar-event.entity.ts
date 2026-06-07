import { Column, Entity } from 'typeorm';
import { BaseEntityWithOrg } from '../../common/entities/base-entity-with-org.entity';

@Entity('calendar_events')
export class CalendarEvent extends BaseEntityWithOrg {
  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'timestamptz' })
  startsAt: Date;

  @Column({ type: 'timestamptz' })
  endsAt: Date;

  @Column({ type: 'uuid', nullable: true })
  createdByUserId: string | null;
}
