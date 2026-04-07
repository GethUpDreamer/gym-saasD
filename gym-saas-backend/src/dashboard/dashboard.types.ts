export interface WeeklyAttendancePoint {
  date: string;
  count: number;
}

export interface DashboardOverviewDto {
  totalAthletes: number;
  activeAthletesWithSubscription: number;
  expiredSubscriptionsCount: number;
  totalRevenueCents: number;
  revenueTodayCents: number;
  revenueThisWeekCents: number;
  revenueThisMonthCents: number;
  todaysAttendanceCount: number;
  weeklyAttendanceTrend: WeeklyAttendancePoint[];
  meta: {
    today: string;
    weekStart: string;
    monthStart: string;
    trendStart: string;
    trendEnd: string;
  };
}

export interface DashboardRevenueDto {
  totalRevenueCents: number;
  revenueTodayCents: number;
  revenueThisWeekCents: number;
  revenueThisMonthCents: number;
  amountsIn: 'cents';
  period: {
    today: string;
    weekStart: string;
    weekEndInclusive: string;
    monthStart: string;
    monthEndInclusive: string;
  };
}

export interface DashboardAttendanceDto {
  todaysAttendanceCount: number;
  weeklyAttendanceTrend: WeeklyAttendancePoint[];
  range: {
    trendStart: string;
    trendEnd: string;
  };
}

export interface GlobalSystemOverviewDto {
  totalOrganizations: number;
  totalUsers: number;
  totalAthletes: number;
  totalRevenueCents: number;
  generatedAt: string;
}

export interface SystemDashboardDto extends GlobalSystemOverviewDto {
  activeOrganizations: number;
  inactiveOrganizations: number;
  /** Organizations with platform billing end date strictly before today (UTC). */
  expiredBillingOrganizations: number;
  recentOrganizations: {
    id: string;
    name: string;
    slug: string;
    createdAt: string;
  }[];
}

export type SystemChartRange = '7d' | '30d' | '12m';

export interface SystemChartsDto {
  range: SystemChartRange;
  revenueSeries: { label: string; revenueCents: number }[];
  organizationsGrowthSeries: { label: string; count: number }[];
  activeVsInactive: { active: number; inactive: number };
}
