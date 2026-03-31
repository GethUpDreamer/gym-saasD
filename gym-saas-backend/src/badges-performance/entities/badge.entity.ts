import { Column, Entity, Unique } from 'typeorm';
import { BaseEntityWithOrg } from '../../common/entities/base-entity-with-org.entity';

/**
 * Achievement / belt / badge earned by athletes.
 * Tenant-scoped via `BaseEntityWithOrg`.
 */
@Entity('badges')
@Unique('UQ_badges_org_name', ['organizationId', 'name'])
export class Badge extends BaseEntityWithOrg {
  @Column({ type: 'varchar', length: 128 })
  name: string;

  @Column({ type: 'text' })
  description: string;

  /**
   * Numeric hierarchy (e.g. 1..N). Allows simple comparisons and future rankings.
   */
  @Column({ type: 'int' })
  level: number;
}
