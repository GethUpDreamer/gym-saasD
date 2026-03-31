import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Subscription } from '../subscriptions/entities/subscription.entity';
import { CreateSubscriptionPlanDto } from './dto/create-subscription-plan.dto';
import { UpdateSubscriptionPlanDto } from './dto/update-subscription-plan.dto';
import { SubscriptionPlan } from './entities/subscription-plan.entity';

@Injectable()
export class SubscriptionPlansService {
  constructor(
    @InjectRepository(SubscriptionPlan)
    private readonly plans: Repository<SubscriptionPlan>,
    @InjectRepository(Subscription)
    private readonly subscriptions: Repository<Subscription>,
  ) {}

  async create(
    organizationId: string,
    dto: CreateSubscriptionPlanDto,
  ): Promise<SubscriptionPlan> {
    const plan = this.plans.create({
      organizationId,
      name: dto.name.trim(),
      durationInDays: dto.durationInDays,
      priceCents: dto.priceCents,
      currency: (dto.currency ?? 'USD').toUpperCase(),
    });
    return this.plans.save(plan);
  }

  async findAll(organizationId: string): Promise<SubscriptionPlan[]> {
    return this.plans.find({
      where: { organizationId },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(organizationId: string, id: string): Promise<SubscriptionPlan> {
    const plan = await this.plans.findOne({ where: { id, organizationId } });
    if (!plan) {
      throw new NotFoundException(`Subscription plan ${id} not found`);
    }
    return plan;
  }

  async update(
    organizationId: string,
    id: string,
    dto: UpdateSubscriptionPlanDto,
  ): Promise<SubscriptionPlan> {
    const plan = await this.findOne(organizationId, id);
    if (dto.name !== undefined) {
      plan.name = dto.name.trim();
    }
    if (dto.durationInDays !== undefined) {
      plan.durationInDays = dto.durationInDays;
    }
    if (dto.priceCents !== undefined) {
      plan.priceCents = dto.priceCents;
    }
    if (dto.currency !== undefined) {
      plan.currency = dto.currency.toUpperCase();
    }
    return this.plans.save(plan);
  }

  async remove(organizationId: string, id: string): Promise<void> {
    await this.findOne(organizationId, id);
    const inUse = await this.subscriptions.exists({
      where: { organizationId, plan: { id } },
    });
    if (inUse) {
      throw new ConflictException(
        'Cannot delete a plan that is referenced by subscriptions',
      );
    }
    await this.plans.delete({ id, organizationId });
  }
}
