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
  recentOrganizations: {
    id: string;
    name: string;
    slug: string;
    createdAt: string;
  }[];
}
