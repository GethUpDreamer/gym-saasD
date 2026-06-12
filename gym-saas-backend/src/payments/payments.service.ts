import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Athlete } from '../athletes/entities/athlete.entity';
import { SubscriptionServiceEntity } from '../subscriptions/entities/subscription-service.entity';
import { Subscription } from '../subscriptions/entities/subscription.entity';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { Payment } from './entities/payment.entity';
import { PaymentMethod } from './enums/payment-method.enum';
import { PaymentStatus } from './enums/payment-status.enum';
import { NotificationService } from '../notifications/notification.service';
import { utcTodayDateString } from '../common/utils/subscription-dates';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment)
    private readonly payments: Repository<Payment>,
    @InjectRepository(Subscription)
    private readonly subscriptions: Repository<Subscription>,
    @InjectRepository(SubscriptionServiceEntity)
    private readonly subscriptionServices: Repository<SubscriptionServiceEntity>,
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
      where: { organizationId, athlete: { id: dto.athleteId } },
      relations: ['athlete'],
    });
    if (!subscription) {
      throw new NotFoundException(
        `No subscription found for athlete ${dto.athleteId}`,
      );
    }

    const assigned = await this.subscriptionServices.find({
      where: { subscription: { id: subscription.id } },
      relations: ['service'],
    });
    if (!assigned.length) {
      throw new BadRequestException(
        'Subscription has no assigned services',
      );
    }

    const override = dto.overridePrices ?? {};
    let monthlyTotal = 0;
    for (const row of assigned) {
      const service = row.service;
      if (!service) continue;
      const overridePrice = override[service.id];
      const price =
        overridePrice !== undefined ? Number(overridePrice) : Number(service.price);
      if (!Number.isFinite(price) || price < 0) {
        throw new BadRequestException('Invalid override price');
      }
      monthlyTotal += price;
    }

    const totalAmount = Number((monthlyTotal * dto.months).toFixed(2));
    const paidAmount = Number(dto.paidAmount.toFixed(2));
    const remainingAmount = Number((totalAmount - paidAmount).toFixed(2));
    if (remainingAmount < 0) {
      throw new BadRequestException('paidAmount cannot exceed totalAmount');
    }

    const startDate = dto.startDate ?? utcTodayDateString();
    const paymentDate = dto.paymentDate ?? utcTodayDateString();
    const endDate =
      dto.endDate ?? this.addMonthsDate(startDate, dto.months);
    if (endDate < startDate) {
      throw new BadRequestException('endDate must be on or after startDate');
    }
    const status =
      remainingAmount > 0 ? PaymentStatus.PENDING : PaymentStatus.PAID;

    const payment = this.payments.create({
      organizationId,
      athlete: { id: dto.athleteId } as Athlete,
      subscription,
      totalAmount: totalAmount.toFixed(2),
      paidAmount: paidAmount.toFixed(2),
      remainingAmount: remainingAmount.toFixed(2),
      months: dto.months,
      amountCents: Math.round(paidAmount * 100),
      paymentDate,
      startDate,
      endDate,
      note: dto.note?.trim() || null,
      overridePrices: dto.overridePrices ?? null,
      method: PaymentMethod.CASH,
      status,
    });
    const saved = await this.payments.save(payment);
    if (saved.status === PaymentStatus.PAID) {
      await this.notifyIfPaymentPaid(organizationId, saved.id);
    }
    return saved;
  }

  async findAll(
    organizationId: string,
    athleteId?: string,
  ): Promise<Payment[]> {
    const where: Record<string, unknown> = { organizationId };
    if (athleteId) {
      where.athlete = { id: athleteId };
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

  async updateNextPaymentDate(
    organizationId: string,
    id: string,
    endDate: string,
  ): Promise<Payment> {
    const payment = await this.findOne(organizationId, id);
    const end = endDate.slice(0, 10);
    if (end < payment.startDate) {
      throw new BadRequestException(
        'endDate must be on or after payment startDate',
      );
    }
    payment.endDate = end;
    return this.payments.save(payment);
  }

  async update(
    organizationId: string,
    id: string,
    dto: UpdatePaymentDto,
  ): Promise<Payment> {
    const payment = await this.findOne(organizationId, id);
    if (dto.note !== undefined) payment.note = dto.note?.trim() || null;
    if (dto.paymentDate !== undefined) payment.paymentDate = dto.paymentDate;
    if (dto.startDate !== undefined) payment.startDate = dto.startDate;
    if (dto.months !== undefined) payment.months = dto.months;
    if (dto.paidAmount !== undefined) payment.paidAmount = dto.paidAmount.toFixed(2);
    if (dto.overridePrices !== undefined) payment.overridePrices = dto.overridePrices ?? null;

    const paid = Number(payment.paidAmount);
    const total = Number(payment.totalAmount);
    payment.remainingAmount = Number((total - paid).toFixed(2)).toFixed(2);
    payment.amountCents = Math.round(paid * 100);
    payment.status =
      Number(payment.remainingAmount) > 0
        ? PaymentStatus.PENDING
        : PaymentStatus.PAID;
    payment.endDate = this.addMonthsDate(payment.startDate, payment.months);
    return this.payments.save(payment);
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

  private addMonthsDate(startDate: string, months: number): string {
    const [year, month, day] = startDate.split('-').map(Number);
    const d = new Date(Date.UTC(year, month - 1, day));
    d.setUTCMonth(d.getUTCMonth() + months);
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(d.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${dd}`;
  }
}
