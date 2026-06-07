export type UserRole =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'COACH'
  | 'STAFF'
  | 'ATHLETE';

export interface Organization {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  email?: string | null;
  phone?: string | null;
  categoryId?: string | null;
  category?: Category | null;
  /** SaaS billing tier label (system-managed). */
  subscriptionPlan?: string;
  isActive?: boolean;
  /** Platform billing period end (UTC date). */
  subscriptionEndDate?: string | null;
}

export interface Category {
  id: string;
  name: string;
  description?: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface User {
  id: string;
  organizationId: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  athleteId?: string | null;
  createdAt: string;
}

export interface SystemDashboard {
  totalOrganizations: number;
  totalUsers: number;
  totalAthletes: number;
  totalRevenueCents: number;
  generatedAt: string;
  activeOrganizations: number;
  inactiveOrganizations: number;
  expiredBillingOrganizations: number;
  recentOrganizations: Array<{
    id: string;
    name: string;
    slug: string;
    createdAt: string;
  }>;
}

export type SystemChartRange = '7d' | '30d' | '12m';

export interface SystemCharts {
  range: SystemChartRange;
  revenueSeries: { label: string; revenueCents: number }[];
  organizationsGrowthSeries: { label: string; count: number }[];
  activeVsInactive: { active: number; inactive: number };
}

export interface DashboardOverview {
  totalAthletes: number;
  activeAthletesWithSubscription: number;
  expiredSubscriptionsCount: number;
  totalRevenueCents: number;
  revenueTodayCents: number;
  revenueThisWeekCents: number;
  revenueThisMonthCents: number;
  todaysAttendanceCount: number;
  weeklyAttendanceTrend: { date: string; count: number }[];
  meta: {
    today: string;
    weekStart: string;
    monthStart: string;
    trendStart: string;
    trendEnd: string;
  };
}

export interface DashboardRevenue {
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

export interface DashboardAttendance {
  todaysAttendanceCount: number;
  weeklyAttendanceTrend: { date: string; count: number }[];
  range: {
    trendStart: string;
    trendEnd: string;
  };
}

export interface CalendarEvent {
  id: string;
  organizationId: string;
  title: string;
  description: string | null;
  startsAt: string;
  endsAt: string;
  createdByUserId: string | null;
  creatorEmail?: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Org catalog for athlete program labels (Settings → athlete categories). */
export interface OrgAthleteCategory {
  id: string;
  organizationId: string;
  name: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type Gender = 'MALE' | 'FEMALE' | 'OTHER' | 'PREFER_NOT_TO_SAY';
export type AthleteLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
export type AthleteStatus = 'ACTIVE' | 'INACTIVE';

export interface Athlete {
  id: string;
  organizationId: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string;
  dateOfBirth: string;
  gender: string;
  status: string;
  joinDate: string;
  level: string;
  category: string;
  medicalNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

export type AthleteDuePaymentStatus = 'EXPIRED' | 'EXPIRING_SOON';

/** Due list row: `subscriptionEndDate` is next period end / next payment date (UTC YYYY-MM-DD). */
export interface AthleteDuePayment {
  athleteId: string;
  name: string;
  phone: string;
  subscriptionEndDate: string;
  status: AthleteDuePaymentStatus;
}

/** Body for POST /athletes (matches Nest CreateAthleteDto). */
export interface CreateAthletePayload {
  firstName: string;
  lastName: string;
  email?: string;
  phone: string;
  dateOfBirth: string;
  gender: Gender;
  status?: AthleteStatus;
  joinDate: string;
  level: AthleteLevel;
  category: string;
  medicalNotes?: string;
}

export interface Subscription {
  id: string;
  organizationId: string;
  startDate: string | null;
  endDate: string | null;
  status: string;
  athlete: { id: string; firstName: string; lastName: string };
  subscriptionServices?: Array<{
    id: string;
    service: { id: string; name: string; price: string; isActive: boolean };
  }>;
}

export type SubscriptionStatus = 'ACTIVE' | 'EXPIRED' | 'CANCELLED';

export interface SubscriptionPlan {
  id: string;
  organizationId: string;
  name: string;
  durationInDays: number;
  priceCents: number;
  currency: string;
  createdAt: string;
  updatedAt: string;
}

/** Body for POST /subscriptions (matches Nest CreateSubscriptionDto). */
export interface CreateSubscriptionPayload {
  athleteId: string;
  serviceIds: string[];
}

export interface Attendance {
  id: string;
  organizationId: string;
  athlete: { id: string; firstName: string; lastName: string };
  checkInTime: string;
  checkOutTime: string | null;
  date: string;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: string;
  organizationId: string;
  totalAmount: string;
  paidAmount: string;
  remainingAmount: string;
  months: number;
  amountCents: number;
  paymentDate: string;
  startDate: string;
  endDate: string;
  method: string;
  status: string;
  athlete: { id: string; firstName: string; lastName: string };
  subscription: { id: string } | null;
  createdAt: string;
}

export type PaymentMethod = 'CASH' | 'CARD' | 'ONLINE';
export type PaymentStatus = 'PAID' | 'PENDING';

/** Body for POST /payments (matches Nest CreatePaymentDto). */
export interface CreatePaymentPayload {
  athleteId: string;
  months: number;
  paidAmount: number;
  paymentDate?: string;
  startDate?: string;
  /** Overrides computed period end (next payment / coverage end). */
  endDate?: string;
  note?: string;
  overridePrices?: Record<string, number>;
}

