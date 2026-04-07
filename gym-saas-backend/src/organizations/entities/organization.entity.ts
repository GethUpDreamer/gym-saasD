import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Category } from '../../categories/entities/category.entity';

@Entity('organizations')
export class Organization {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 128, unique: true })
  slug: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  email?: string | null;

  @Column({ type: 'varchar', length: 32, nullable: true })
  phone?: string | null;

  @Column({ type: 'uuid', nullable: true })
  categoryId?: string | null;

  @ManyToOne(() => Category, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'categoryId' })
  category?: Category | null;

  /** SaaS billing tier label for this gym (system-managed). */
  @Column({ type: 'varchar', length: 64, default: 'Free' })
  subscriptionPlan: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  /** SaaS billing period end (UTC date). Null = no platform billing deadline tracked. */
  @Column({ type: 'date', nullable: true })
  subscriptionEndDate?: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
