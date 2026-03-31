import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Athlete } from '../athletes/entities/athlete.entity';
import { Attendance } from '../attendance/entities/attendance.entity';
import { Organization } from '../organizations/entities/organization.entity';
import { Payment } from '../payments/entities/payment.entity';
import { PaymentStatus } from '../payments/enums/payment-status.enum';
import { Subscription } from '../subscriptions/entities/subscription.entity';
import { SubscriptionStatus } from '../subscriptions/enums/subscription-status.enum';
import { User } from '../users/entities/user.entity';
import type {
  DashboardAttendanceDto,
  DashboardOverviewDto,
  DashboardRevenueDto,
  GlobalSystemOverviewDto,
  SystemDashboardDto,
  WeeklyAttendancePoint,
} from './dashboard.types';
import {
  addUtcDays,
  startOfUtcIsoWeekMonday,
  startOfUtcMonth,
  utcTodayDateString,
} from './utils/dashboard-dates';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Organization)
    private readonly organizations: Repository<Organization>,
    @InjectRepository(Athlete)
    private readonly athletes: Repository<Athlete>,
    @InjectRepository(Subscription)
    private readonly subscriptions: Repository<Subscription>,
    @InjectRepository(Payment)
    private readonly payments: Repository<Payment>,
    @InjectRepository(Attendance)
    private readonly attendance: Repository<Attendance>,
    @InjectRepository(User)
    private readonly users: Repository<User>,
  ) {}

  async getOverview(organizationId: string): Promise<DashboardOverviewDto> {
    const today = utcTodayDateString();
    const weekStart = startOfUtcIsoWeekMonday(today);
    const monthStart = startOfUtcMonth(today);
    const trendStart = addUtcDays(today, -6);

    const [
      totalAthletes,
      activeAthletesWithSubscription,
      expiredSubscriptionsCount,
      totalRevenueCents,
      revenueTodayCents,
      revenueThisWeekCents,
      revenueThisMonthCents,
      todaysAttendanceCount,
      weeklyAttendanceTrend,
    ] = await Promise.all([
      this.countAthletes(organizationId),
      this.countActiveAthletesWithSubscription(organizationId, today),
      this.countExpiredSubscriptions(organizationId, today),
      this.sumPaidRevenue(organizationId),
      this.sumPaidRevenueInRange(organizationId, today, today),
      this.sumPaidRevenueInRange(organizationId, weekStart, today),
      this.sumPaidRevenueInRange(organizationId, monthStart, today),
      this.countAttendanceOnDate(organizationId, today),
      this.getWeeklyAttendanceTrend(organizationId, trendStart, today),
    ]);

    return {
      totalAthletes,
      activeAthletesWithSubscription,
      expiredSubscriptionsCount,
      totalRevenueCents,
      revenueTodayCents,
      revenueThisWeekCents,
      revenueThisMonthCents,
      todaysAttendanceCount,
      weeklyAttendanceTrend,
      meta: {
        today,
        weekStart,
        monthStart,
        trendStart,
        trendEnd: today,
      },
    };
  }

  async getRevenue(organizationId: string): Promise<DashboardRevenueDto> {
    const today = utcTodayDateString();
    const weekStart = startOfUtcIsoWeekMonday(today);
    const monthStart = startOfUtcMonth(today);

    const [
      totalRevenueCents,
      revenueTodayCents,
      revenueThisWeekCents,
      revenueThisMonthCents,
    ] = await Promise.all([
      this.sumPaidRevenue(organizationId),
      this.sumPaidRevenueInRange(organizationId, today, today),
      this.sumPaidRevenueInRange(organizationId, weekStart, today),
      this.sumPaidRevenueInRange(organizationId, monthStart, today),
    ]);

    return {
      totalRevenueCents,
      revenueTodayCents,
      revenueThisWeekCents,
      revenueThisMonthCents,
      amountsIn: 'cents',
      period: {
        today,
        weekStart,
        weekEndInclusive: today,
        monthStart,
        monthEndInclusive: today,
      },
    };
  }

  async getAttendance(organizationId: string): Promise<DashboardAttendanceDto> {
    const today = utcTodayDateString();
    const trendStart = addUtcDays(today, -6);

    const [todaysAttendanceCount, weeklyAttendanceTrend] = await Promise.all([
      this.countAttendanceOnDate(organizationId, today),
      this.getWeeklyAttendanceTrend(organizationId, trendStart, today),
    ]);

    return {
      todaysAttendanceCount,
      weeklyAttendanceTrend,
      range: { trendStart, trendEnd: today },
    };
  }

  async getGlobalOverview(): Promise<GlobalSystemOverviewDto> {
    const [totalOrganizations, totalUsers, totalAthletes, totalRevenueRaw] =
      await Promise.all([
        this.organizations.count(),
        this.users.count(),
        this.athletes.count(),
        this.payments
          .createQueryBuilder('p')
          .select('COALESCE(SUM(p.amountCents), 0)', 'total')
          .andWhere('p.status = :paid', { paid: PaymentStatus.PAID })
          .getRawOne<{ total: string }>(),
      ]);

    return {
      totalOrganizations,
      totalUsers,
      totalAthletes,
      totalRevenueCents: Number(totalRevenueRaw?.total ?? 0),
      generatedAt: new Date().toISOString(),
    };
  }

  async getSystemDashboard(): Promise<SystemDashboardDto> {
    const overview = await this.getGlobalOverview();
    const recentOrganizations = await this.organizations.find({
      order: { createdAt: 'DESC' },
      take: 10,
      select: {
        id: true,
        name: true,
        slug: true,
        createdAt: true,
      },
    });

    return {
      ...overview,
      recentOrganizations: recentOrganizations.map((o) => ({
        id: o.id,
        name: o.name,
        slug: o.slug,
        createdAt: o.createdAt.toISOString(),
      })),
    };
  }

  private async countAthletes(organizationId: string): Promise<number> {
    return this.athletes.count({ where: { organizationId } });
  }

  /** Distinct members with a subscription active on `asOfDate` (UTC). */
  private async countActiveAthletesWithSubscription(
    organizationId: string,
    asOfDate: string,
  ): Promise<number> {
    const raw = await this.subscriptions
      .createQueryBuilder('s')
      .select('COUNT(DISTINCT s.athleteId)', 'cnt')
      .where('s.organizationId = :organizationId', { organizationId })
      .andWhere('s.status = :active', { active: SubscriptionStatus.ACTIVE })
      .andWhere('s.startDate <= :asOf', { asOf: asOfDate })
      .andWhere('s.endDate >= :asOf', { asOf: asOfDate })
      .getRawOne<{ cnt: string }>();
    return Number(raw?.cnt ?? 0);
  }

  /** Lapsed by date or explicitly expired. */
  private async countExpiredSubscriptions(
    organizationId: string,
    today: string,
  ): Promise<number> {
    return this.subscriptions
      .createQueryBuilder('s')
      .where('s.organizationId = :organizationId', { organizationId })
      .andWhere(
        '(s.endDate < :today OR s.status = :expired)',
        { today, expired: SubscriptionStatus.EXPIRED },
      )
      .getCount();
  }

  private async sumPaidRevenue(organizationId: string): Promise<number> {
    const raw = await this.payments
      .createQueryBuilder('p')
      .select('COALESCE(SUM(p.amountCents), 0)', 'total')
      .where('p.organizationId = :organizationId', { organizationId })
      .andWhere('p.status = :paid', { paid: PaymentStatus.PAID })
      .getRawOne<{ total: string }>();
    return Number(raw?.total ?? 0);
  }

  private async sumPaidRevenueInRange(
    organizationId: string,
    fromDate: string,
    toDate: string,
  ): Promise<number> {
    const raw = await this.payments
      .createQueryBuilder('p')
      .select('COALESCE(SUM(p.amountCents), 0)', 'total')
      .where('p.organizationId = :organizationId', { organizationId })
      .andWhere('p.status = :paid', { paid: PaymentStatus.PAID })
      .andWhere('p.paymentDate BETWEEN :from AND :to', {
        from: fromDate,
        to: toDate,
      })
      .getRawOne<{ total: string }>();
    return Number(raw?.total ?? 0);
  }

  private async countAttendanceOnDate(
    organizationId: string,
    date: string,
  ): Promise<number> {
    return this.attendance.count({
      where: { organizationId, date },
    });
  }

  /** Seven UTC days ending `endDate`, including zeros for days without rows. */
  private async getWeeklyAttendanceTrend(
    organizationId: string,
    startDate: string,
    endDate: string,
  ): Promise<WeeklyAttendancePoint[]> {
    const rows = await this.attendance
      .createQueryBuilder('a')
      .select('a.date', 'date')
      .addSelect('CAST(COUNT(*) AS INTEGER)', 'count')
      .where('a.organizationId = :organizationId', { organizationId })
      .andWhere('a.date BETWEEN :start AND :end', { start: startDate, end: endDate })
      .groupBy('a.date')
      .orderBy('a.date', 'ASC')
      .getRawMany<{ date: string; count: string }>();

    const byDate = new Map<string, number>();
    for (const r of rows) {
      byDate.set(r.date, Number(r.count));
    }

    const trend: WeeklyAttendancePoint[] = [];
    let cursor = startDate;
    while (cursor <= endDate) {
      trend.push({ date: cursor, count: byDate.get(cursor) ?? 0 });
      cursor = addUtcDays(cursor, 1);
    }
    return trend;
  }
}
