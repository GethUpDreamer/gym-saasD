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
  SystemChartsDto,
  SystemChartRange,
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
    const today = utcTodayDateString();
    const [
      activeOrganizations,
      inactiveOrganizations,
      expiredBillingOrganizations,
      recentOrganizations,
    ] = await Promise.all([
      this.organizations.count({ where: { isActive: true } }),
      this.organizations.count({ where: { isActive: false } }),
      this.organizations
        .createQueryBuilder('o')
        .where('o.subscriptionEndDate IS NOT NULL')
        .andWhere('o.subscriptionEndDate < :today', { today })
        .getCount(),
      this.organizations.find({
        order: { createdAt: 'DESC' },
        take: 10,
        select: {
          id: true,
          name: true,
          slug: true,
          createdAt: true,
        },
      }),
    ]);

    return {
      ...overview,
      activeOrganizations,
      inactiveOrganizations,
      expiredBillingOrganizations,
      recentOrganizations: recentOrganizations.map((o) => ({
        id: o.id,
        name: o.name,
        slug: o.slug,
        createdAt: o.createdAt.toISOString(),
      })),
    };
  }

  async getSystemCharts(range: SystemChartRange): Promise<SystemChartsDto> {
    const today = utcTodayDateString();
    const active = await this.organizations.count({
      where: { isActive: true },
    });
    const inactive = await this.organizations.count({
      where: { isActive: false },
    });
    const activeVsInactive = { active, inactive };

    if (range === '7d') {
      const start = addUtcDays(today, -6);
      const [revenueSeries, organizationsGrowthSeries] = await Promise.all([
        this.globalRevenueByDay(start, today),
        this.organizationsCreatedByDay(start, today),
      ]);
      return {
        range,
        revenueSeries,
        organizationsGrowthSeries,
        activeVsInactive,
      };
    }

    if (range === '30d') {
      const start = addUtcDays(today, -29);
      const [revenueSeries, organizationsGrowthSeries] = await Promise.all([
        this.globalRevenueByDay(start, today),
        this.organizationsCreatedByDay(start, today),
      ]);
      return {
        range,
        revenueSeries,
        organizationsGrowthSeries,
        activeVsInactive,
      };
    }

    const { monthKeys, startDate, endDate } = this.lastTwelveMonthKeys(today);
    const [revenueSeries, organizationsGrowthSeries] = await Promise.all([
      this.globalRevenueByMonth(startDate, endDate, monthKeys),
      this.organizationsCreatedByMonth(startDate, endDate, monthKeys),
    ]);
    return {
      range: '12m',
      revenueSeries,
      organizationsGrowthSeries,
      activeVsInactive,
    };
  }

  private lastTwelveMonthKeys(today: string): {
    monthKeys: string[];
    startDate: string;
    endDate: string;
  } {
    const [y0, m0] = today.split('-').map(Number);
    const monthKeys: string[] = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(Date.UTC(y0, m0 - 1 - i, 1));
      const y = d.getUTCFullYear();
      const m = String(d.getUTCMonth() + 1).padStart(2, '0');
      monthKeys.push(`${y}-${m}`);
    }
    const [sy, sm] = monthKeys[0].split('-').map(Number);
    const startDate = `${sy}-${String(sm).padStart(2, '0')}-01`;
    return { monthKeys, startDate, endDate: today };
  }

  private async globalRevenueByDay(
    startDate: string,
    endDate: string,
  ): Promise<{ label: string; revenueCents: number }[]> {
    const rows = await this.payments
      .createQueryBuilder('p')
      .select('p.paymentDate', 'd')
      .addSelect('SUM(p.amountCents)', 'total')
      .where('p.status = :paid', { paid: PaymentStatus.PAID })
      .andWhere('p.paymentDate BETWEEN :start AND :end', {
        start: startDate,
        end: endDate,
      })
      .groupBy('p.paymentDate')
      .orderBy('p.paymentDate', 'ASC')
      .getRawMany<{ d: string | Date; total: string }>();

    const byDay = new Map<string, number>();
    for (const r of rows) {
      const key =
        typeof r.d === 'string'
          ? r.d.slice(0, 10)
          : (r.d as Date).toISOString().slice(0, 10);
      byDay.set(key, Number(r.total));
    }

    const out: { label: string; revenueCents: number }[] = [];
    let cursor = startDate;
    while (cursor <= endDate) {
      out.push({ label: cursor, revenueCents: byDay.get(cursor) ?? 0 });
      cursor = addUtcDays(cursor, 1);
    }
    return out;
  }

  private async organizationsCreatedByDay(
    startDate: string,
    endDate: string,
  ): Promise<{ label: string; count: number }[]> {
    const rows = await this.organizations.manager.query<
      { d: string; cnt: string }[]
    >(
      `
      SELECT (o."createdAt" AT TIME ZONE 'UTC')::date::text AS d, COUNT(*)::text AS cnt
      FROM organizations o
      WHERE (o."createdAt" AT TIME ZONE 'UTC')::date >= $1::date
        AND (o."createdAt" AT TIME ZONE 'UTC')::date <= $2::date
      GROUP BY 1
      ORDER BY 1
    `,
      [startDate, endDate],
    );

    const byDay = new Map<string, number>();
    for (const r of rows) {
      byDay.set(r.d.slice(0, 10), Number(r.cnt));
    }

    const out: { label: string; count: number }[] = [];
    let cursor = startDate;
    while (cursor <= endDate) {
      out.push({ label: cursor, count: byDay.get(cursor) ?? 0 });
      cursor = addUtcDays(cursor, 1);
    }
    return out;
  }

  private async globalRevenueByMonth(
    startDate: string,
    endDate: string,
    monthKeys: string[],
  ): Promise<{ label: string; revenueCents: number }[]> {
    const raw = await this.payments.manager.query<
      { ym: string; total: string }[]
    >(
      `
      SELECT to_char("paymentDate", 'YYYY-MM') AS ym, SUM("amountCents")::bigint::text AS total
      FROM payments
      WHERE status = $1 AND "paymentDate" >= $2::date AND "paymentDate" <= $3::date
      GROUP BY 1
      ORDER BY 1
    `,
      [PaymentStatus.PAID, startDate, endDate],
    );

    const byYm = new Map<string, number>();
    for (const r of raw) {
      byYm.set(r.ym, Number(r.total));
    }

    return monthKeys.map((ym) => ({
      label: ym,
      revenueCents: byYm.get(ym) ?? 0,
    }));
  }

  private async organizationsCreatedByMonth(
    startDate: string,
    endDate: string,
    monthKeys: string[],
  ): Promise<{ label: string; count: number }[]> {
    const raw = await this.organizations.manager.query<
      { ym: string; cnt: string }[]
    >(
      `
      SELECT to_char((o."createdAt" AT TIME ZONE 'UTC'), 'YYYY-MM') AS ym,
             COUNT(*)::bigint::text AS cnt
      FROM organizations o
      WHERE (o."createdAt" AT TIME ZONE 'UTC')::date >= $1::date
        AND (o."createdAt" AT TIME ZONE 'UTC')::date <= $2::date
      GROUP BY 1
      ORDER BY 1
    `,
      [startDate, endDate],
    );

    const byYm = new Map<string, number>();
    for (const r of raw) {
      byYm.set(r.ym, Number(r.cnt));
    }

    return monthKeys.map((ym) => ({
      label: ym,
      count: byYm.get(ym) ?? 0,
    }));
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
      .andWhere('(s.endDate < :today OR s.status = :expired)', {
        today,
        expired: SubscriptionStatus.EXPIRED,
      })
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
      .andWhere('a.date BETWEEN :start AND :end', {
        start: startDate,
        end: endDate,
      })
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
