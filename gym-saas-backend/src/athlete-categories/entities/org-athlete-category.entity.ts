import { Column, Entity, Index } from 'typeorm';
import { BaseEntityWithOrg } from '../../common/entities/base-entity-with-org.entity';

/** Per-organization labels for athlete programs (e.g. fitness, boxing). */
@Entity('org_athlete_categories')
@Index('UQ_org_athlete_categories_org_name', ['organizationId', 'name'], {
  unique: true,
})
export class OrgAthleteCategoryEntity extends BaseEntityWithOrg {
  @Column({ type: 'varchar', length: 160 })
  name: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;
}
