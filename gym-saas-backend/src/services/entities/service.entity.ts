import { Column, Entity } from 'typeorm';
import { BaseEntityWithOrg } from '../../common/entities/base-entity-with-org.entity';

@Entity('services')
export class ServiceEntity extends BaseEntityWithOrg {
  @Column({ type: 'varchar', length: 160 })
  name: string;

  @Column({ type: 'numeric', precision: 10, scale: 2 })
  price: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;
}
