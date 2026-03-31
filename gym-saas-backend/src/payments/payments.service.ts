import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Athlete } from '../athletes/entities/athlete.entity';
import { Subscription } from '../subscriptions/entities/subscription.entity';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { Payment } from './entities/payment.entity';
import { PaymentStatus } from './enums/payment-status.enum';
import { NotificationService } from '../notifications/notification.service';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment)
    private readonly payments: Repository<Payment>,
    @InjectRepository(Subscription)
    private readonly subscriptions: Repository<Subscription>,
    @InjectRepository(Athlete)
    private readonly athletes: Repository<Athlete>,
    private readonly notifications: NotificationService,
  ) {}

  async create(
    organizationId: string,
    dto: CreatePaymentDto,
  ): Promise<Payment> {
    await this.ensureAthleteInOrg(organizationId, dto.athleteId);
    const subscription = await this.subscriptions.findOne({
      where: { id: dto.subscriptionId, organizationId },
      relations: ['athlete'],
    });
    if (!subscription) {
      throw new NotFoundException(
        `Subscription ${dto.subscriptionId} not found`,
      );
    }
    if (subscription.athlete.id !== dto.athleteId) {
      throw new BadRequestException(
        'athleteId does not match the subscription member',
      );
    }

    const payment = this.payments.create({
      organizationId,
      athlete: { id: dto.athleteId },
      subscription,
      amountCents: dto.amountCents,
      paymentDate: dto.paymentDate,
      method: dto.method,
      status: dto.status ?? PaymentStatus.PAID,
    });
    const saved = await this.payments.save(payment);
    if (saved.status === PaymentStatus.PAID) {
      await this.notifyIfPaymentPaid(organizationId, saved.id);
    }
    return saved;
  }

  async findAll(
    organizationId: string,
    subscriptionId?: string,
  ): Promise<Payment[]> {
    const where: Record<string, unknown> = { organizationId };
    if (subscriptionId) {
      where.subscription = { id: subscriptionId };
    }
    return this.payments.find({
      where,
      relations: ['athlete', 'subscription'],
      order: { paymentDate: 'DESC', createdAt: 'DESC' },
    });
  }

  async findOne(organizationId: string, id: string): Promise<Payment> {
    const payment = await this.payments.findOne({
      where: { id, organizationId },
      relations: ['athlete', 'subscription'],
    });
    if (!payment) {
      throw new NotFoundException(`Payment ${id} not found`);
    }
    return payment;
  }

  async update(
    organizationId: string,
    id: string,
    dto: UpdatePaymentDto,
  ): Promise<Payment> {
    const payment = await this.findOne(organizationId, id);
    const previousStatus = payment.status;
    if (dto.athleteId !== undefined) {
      await this.ensureAthleteInOrg(organizationId, dto.athleteId);
      payment.athlete = { id: dto.athleteId } as Athlete;
    }
    if (dto.subscriptionId !== undefined) {
      const subscription = await this.subscriptions.findOne({
        where: { id: dto.subscriptionId, organizationId },
        relations: ['athlete'],
      });
      if (!subscription) {
        throw new NotFoundException(
          `Subscription ${dto.subscriptionId} not found`,
        );
      }
      const targetAthleteId =
        dto.athleteId ?? payment.athlete?.id;
      if (
        targetAthleteId &&
        subscription.athlete.id !== targetAthleteId
      ) {
        throw new BadRequestException(
          'athleteId does not match the subscription member',
        );
      }
      payment.subscription = subscription;
    }
    if (dto.amountCents !== undefined) {
      payment.amountCents = dto.amountCents;
    }
    if (dto.paymentDate !== undefined) {
      payment.paymentDate = dto.paymentDate;
    }
    if (dto.method !== undefined) {
      payment.method = dto.method;
    }
    if (dto.status !== undefined) {
      payment.status = dto.status;
    }
    const saved = await this.payments.save(payment);
    const becamePaid =
      saved.status === PaymentStatus.PAID &&
      previousStatus !== PaymentStatus.PAID;
    if (becamePaid) {
      await this.notifyIfPaymentPaid(organizationId, saved.id);
    }
    return saved;
  }

  async remove(organizationId: string, id: string): Promise<void> {
    const payment = await this.findOne(organizationId, id);
    await this.payments.remove(payment);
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

  private async notifyIfPaymentPaid(
    organizationId: string,
    paymentId: string,
  ): Promise<void> {
    const full = await this.payments.findOne({
      where: { id: paymentId, organizationId },
      relations: ['athlete'],
    });
    if (!full || full.status !== PaymentStatus.PAID) {
      return;
    }
    void this.notifications.sendPaymentConfirmation(full.athlete, full);
  }
}
