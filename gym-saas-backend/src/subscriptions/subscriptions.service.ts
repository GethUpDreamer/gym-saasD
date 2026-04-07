import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThanOrEqual, MoreThanOrEqual, Repository } from 'typeorm';
import { Athlete } from '../athletes/entities/athlete.entity';
import { Payment } from '../payments/entities/payment.entity';
import {
  computeInclusiveEndDate,
  utcTodayDateString,
} from '../common/utils/subscription-dates';
import { SubscriptionPlan } from '../subscription-plans/entities/subscription-plan.entity';
import { CreateSubscriptionDto } from './dto/create-subscription.dto';
import { UpdateSubscriptionDto } from './dto/update-subscription.dto';
import { Subscription } from './entities/subscription.entity';
import { NotificationService } from '../notifications/notification.service';
import { SubscriptionStatus } from './enums/subscription-status.enum';

@Injectable()
export class SubscriptionsService {
  constructor(
    @InjectRepository(Subscription)
    private readonly subscriptions: Repository<Subscription>,
    @InjectRepository(SubscriptionPlan)
    private readonly plans: Repository<SubscriptionPlan>,
    @InjectRepository(Athlete)
    private readonly athletes: Repository<Athlete>,
    @InjectRepository(Payment)
    private readonly payments: Repository<Payment>,
    private readonly notifications: NotificationService,
  ) {}

  async create(
    organizationId: string,
    dto: CreateSubscriptionDto,
  ): Promise<Subscription> {
    await this.ensureAthleteInOrg(organizationId, dto.athleteId);
    const plan = await this.plans.findOne({
      where: { id: dto.planId, organizationId },
    });
    if (!plan) {
      throw new NotFoundException(`Subscription plan ${dto.planId} not found`);
    }
    const startDate = dto.startDate ?? utcTodayDateString();
    const endDate = computeInclusiveEndDate(startDate, plan.durationInDays);
    const sub = this.subscriptions.create({
      organizationId,
      athlete: { id: dto.athleteId },
      plan,
      startDate,
      endDate,
      status: dto.status ?? SubscriptionStatus.ACTIVE,
    });
    const saved = await this.subscriptions.save(sub);
    const withRelations = await this.subscriptions.findOne({
      where: { id: saved.id, organizationId },
      relations: ['athlete', 'plan'],
    });
    if (withRelations) {
      void this.notifications.sendSubscriptionCreated(
        withRelations.athlete,
        withRelations,
      );
    }
    return saved;
  }

  async findAll(
    organizationId: string,
    athleteId?: string,
  ): Promise<Subscription[]> {
    const where: Record<string, unknown> = { organizationId };
    if (athleteId) {
      where.athlete = { id: athleteId };
    }
    return this.subscriptions.find({
      where,
      relations: ['athlete', 'plan'],
      order: { createdAt: 'DESC' },
    });
  }

  async findActiveForAthlete(
    organizationId: string,
    athleteId: string,
  ): Promise<Subscription | null> {
    await this.ensureAthleteInOrg(organizationId, athleteId);
    const today = utcTodayDateString();
    return this.subscriptions.findOne({
      where: {
        organizationId,
        athlete: { id: athleteId },
        status: SubscriptionStatus.ACTIVE,
        startDate: LessThanOrEqual(today),
        endDate: MoreThanOrEqual(today),
      },
      relations: ['plan', 'athlete'],
      order: { endDate: 'DESC' },
    });
  }

  async findOne(organizationId: string, id: string): Promise<Subscription> {
    const sub = await this.subscriptions.findOne({
      where: { id, organizationId },
      relations: ['athlete', 'plan'],
    });
    if (!sub) {
      throw new NotFoundException(`Subscription ${id} not found`);
    }
    return sub;
  }

  async update(
    organizationId: string,
    id: string,
    dto: UpdateSubscriptionDto,
  ): Promise<Subscription> {
    const sub = await this.findOne(organizationId, id);
    if (dto.athleteId !== undefined) {
      await this.ensureAthleteInOrg(organizationId, dto.athleteId);
      sub.athlete = { id: dto.athleteId } as Athlete;
    }
    let plan = sub.plan;
    if (dto.planId !== undefined) {
      const next = await this.plans.findOne({
        where: { id: dto.planId, organizationId },
      });
      if (!next) {
        throw new NotFoundException(
          `Subscription plan ${dto.planId} not found`,
        );
      }
      plan = next;
      sub.plan = next;
    }
    if (dto.startDate !== undefined) {
      sub.startDate = dto.startDate;
    }
    if (dto.status !== undefined) {
      sub.status = dto.status;
    }
    if (dto.planId !== undefined || dto.startDate !== undefined) {
      const start = sub.startDate;
      sub.endDate = computeInclusiveEndDate(start, plan.durationInDays);
    }
    return this.subscriptions.save(sub);
  }

  async remove(organizationId: string, id: string): Promise<void> {
    const sub = await this.findOne(organizationId, id);
    const hasPayments = await this.payments.exists({
      where: { organizationId, subscription: { id: sub.id } },
    });
    if (hasPayments) {
      throw new ConflictException(
        'Cannot delete a subscription that has payments recorded',
      );
    }
    await this.subscriptions.remove(sub);
  }

  private async ensureAthleteInOrg(
    organizationId: string,
    athleteId: string,
  ): Promise<void> {
    const ok = await this.athletes.exists({
      where: { id: athleteId, organizationId },
    });
    if (!ok) {
      throw new NotFoundException(`Athlete ${athleteId} not found`);
    }
  }
}
