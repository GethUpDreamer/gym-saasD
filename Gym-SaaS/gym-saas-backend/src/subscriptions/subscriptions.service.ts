import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, LessThanOrEqual, MoreThanOrEqual, Repository } from 'typeorm';
import { Athlete } from '../athletes/entities/athlete.entity';
import { Payment } from '../payments/entities/payment.entity';
import { utcTodayDateString } from '../common/utils/subscription-dates';
import { ServiceEntity } from '../services/entities/service.entity';
import { CreateSubscriptionDto } from './dto/create-subscription.dto';
import { UpdateSubscriptionDto } from './dto/update-subscription.dto';
import { Subscription } from './entities/subscription.entity';
import { SubscriptionServiceEntity } from './entities/subscription-service.entity';
import { SubscriptionStatus } from './enums/subscription-status.enum';

@Injectable()
export class SubscriptionsService {
  constructor(
    @InjectRepository(Subscription)
    private readonly subscriptions: Repository<Subscription>,
    @InjectRepository(SubscriptionServiceEntity)
    private readonly subscriptionServices: Repository<SubscriptionServiceEntity>,
    @InjectRepository(ServiceEntity)
    private readonly services: Repository<ServiceEntity>,
    @InjectRepository(Athlete)
    private readonly athletes: Repository<Athlete>,
    @InjectRepository(Payment)
    private readonly payments: Repository<Payment>,
  ) {}

  async create(
    organizationId: string,
    dto: CreateSubscriptionDto,
  ): Promise<Subscription> {
    await this.ensureAthleteInOrg(organizationId, dto.athleteId);
    const serviceIds = [...new Set(dto.serviceIds)];
    const found = await this.services.find({
      where: { id: In(serviceIds), organizationId, isActive: true },
    });
    if (found.length !== serviceIds.length) {
      throw new BadRequestException(
        'One or more services are invalid or inactive',
      );
    }

    let subscription = await this.subscriptions.findOne({
      where: { organizationId, athlete: { id: dto.athleteId } },
      relations: ['athlete'],
    });

    if (!subscription) {
      subscription = await this.subscriptions.save(
        this.subscriptions.create({
          organizationId,
          athlete: { id: dto.athleteId } as Athlete,
          status: SubscriptionStatus.ACTIVE,
          startDate: null,
          endDate: null,
        }),
      );
    }

    await this.subscriptionServices.delete({ subscription: { id: subscription.id } });
    await this.subscriptionServices.insert(
      serviceIds.map((serviceId) => ({
        subscription: { id: subscription!.id } as Subscription,
        service: { id: serviceId } as ServiceEntity,
      })),
    );
    return this.findByAthlete(organizationId, dto.athleteId);
  }

  async findAll(organizationId: string): Promise<Subscription[]> {
    return this.subscriptions.find({
      where: { organizationId },
      relations: ['athlete', 'subscriptionServices', 'subscriptionServices.service'],
      order: { createdAt: 'DESC' },
    });
  }

  async findByAthlete(
    organizationId: string,
    athleteId: string,
  ): Promise<Subscription> {
    await this.ensureAthleteInOrg(organizationId, athleteId);
    const sub = await this.subscriptions.findOne({
      where: { organizationId, athlete: { id: athleteId } },
      relations: ['athlete', 'subscriptionServices', 'subscriptionServices.service'],
    });
    if (!sub) throw new NotFoundException(`Subscription for athlete ${athleteId} not found`);
    return sub;
  }

  async findActiveForAthlete(
    organizationId: string,
    athleteId: string,
  ): Promise<Subscription | null> {
    await this.ensureAthleteInOrg(organizationId, athleteId);
    const today = utcTodayDateString();
    const hasActivePaidRange = await this.payments.exists({
      where: {
        organizationId,
        athlete: { id: athleteId },
        startDate: LessThanOrEqual(today),
        endDate: MoreThanOrEqual(today),
      },
    });
    if (!hasActivePaidRange) return null;
    return this.findByAthlete(organizationId, athleteId);
  }

  async findOne(organizationId: string, id: string): Promise<Subscription> {
    const sub = await this.subscriptions.findOne({
      where: { id, organizationId },
      relations: ['athlete', 'subscriptionServices', 'subscriptionServices.service'],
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
    const serviceIds = [...new Set(dto.serviceIds)];
    const found = await this.services.find({
      where: { id: In(serviceIds), organizationId, isActive: true },
    });
    if (found.length !== serviceIds.length) {
      throw new BadRequestException(
        'One or more services are invalid or inactive',
      );
    }
    await this.subscriptionServices.delete({ subscription: { id: sub.id } });
    await this.subscriptionServices.insert(
      serviceIds.map((serviceId) => ({
        subscription: { id: sub.id } as Subscription,
        service: { id: serviceId } as ServiceEntity,
      })),
    );
    return this.findOne(organizationId, sub.id);
  }

  async remove(organizationId: string, id: string): Promise<void> {
    const sub = await this.findOne(organizationId, id);
    await this.subscriptionServices.delete({ subscription: { id: sub.id } });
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
