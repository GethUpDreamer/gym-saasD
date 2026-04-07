import React, { useEffect, useMemo, useState } from 'react';
import {
  fetchDashboardAttendance,
  fetchDashboardOverview,
  fetchDashboardRevenue,
} from '../services/dashboard.service';
import { getApiErrorMessage } from '../services/api';
import type {
  DashboardAttendance,
  DashboardOverview,
  DashboardRevenue,
} from '../types/api';
import { AthletesToPayCard } from '../components/AthletesToPayCard';
import { StatCard } from '../components/StatCard';
import { useTranslation } from 'react-i18next';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

function money(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export default function DashboardPage() {
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [revenue, setRevenue] = useState<DashboardRevenue | null>(null);
  const [attendance, setAttendance] = useState<DashboardAttendance | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { t } = useTranslation();

  const revenueChartData = useMemo(() => {
    if (!revenue) return [];
    return [
      {
        label: new Date(
          `${revenue.period.monthStart}T00:00:00.000Z`,
        ).toLocaleDateString(undefined, { month: 'short', year: 'numeric' }),
        revenue: Number((revenue.revenueThisMonthCents / 100).toFixed(2)),
      },
    ];
  }, [revenue]);

  const attendanceChartData = useMemo(() => {
    if (!attendance) return [];
    return attendance.weeklyAttendanceTrend.map((point) => ({
      day: new Date(`${point.date}T00:00:00.000Z`).toLocaleDateString(
        undefined,
        { weekday: 'short' },
      ),
      count: point.count,
    }));
  }, [attendance]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [overviewData, revenueData, attendanceData] = await Promise.all([
          fetchDashboardOverview(),
          fetchDashboardRevenue(),
          fetchDashboardAttendance(),
        ]);
        if (!cancelled) {
          setOverview(overviewData);
          setRevenue(revenueData);
          setAttendance(attendanceData);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            getApiErrorMessage(
              err,
              'Failed to load dashboard. You may need ADMIN access.',
            ),
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-28 animate-pulse rounded-xl border border-zinc-800 bg-zinc-900/40"
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-red-200">
        {error}
      </div>
    );
  }

  if (!overview || !revenue || !attendance) return null;

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t('dashboard.totalAthletes')}
          value={String(overview.totalAthletes)}
        />
        <StatCard
          label={t('dashboard.activeAthletes')}
          value={String(overview.activeAthletesWithSubscription)}
          hint={t('dashboard.activeSubscriptionHint')}
        />
        <StatCard
          label={t('dashboard.revenueThisMonth')}
          value={money(revenue.revenueThisMonthCents)}
        />
        <StatCard
          label={t('dashboard.todaysAttendance')}
          value={String(attendance.todaysAttendanceCount)}
        />
      </div>

      <AthletesToPayCard />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 sm:p-5">
          <div className="mb-4 text-sm font-medium text-zinc-300">
            {t('dashboard.revenueChartTitle')}
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueChartData} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#3f3f46" />
                <XAxis dataKey="label" tick={{ fill: '#a1a1aa', fontSize: 12 }} axisLine={{ stroke: '#52525b' }} tickLine={{ stroke: '#52525b' }} />
                <YAxis tick={{ fill: '#a1a1aa', fontSize: 12 }} axisLine={{ stroke: '#52525b' }} tickLine={{ stroke: '#52525b' }} />
                <Tooltip
                  cursor={{ fill: 'rgba(245,158,11,0.08)' }}
                  contentStyle={{
                    backgroundColor: '#09090b',
                    border: '1px solid #3f3f46',
                    borderRadius: 8,
                    color: '#e4e4e7',
                  }}
                  formatter={(value: number) => [
                    `$${value.toFixed(2)}`,
                    t('dashboard.revenue'),
                  ]}
                />
                <Bar dataKey="revenue" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 sm:p-5">
          <div className="mb-4 text-sm font-medium text-zinc-300">
            {t('dashboard.attendanceChartTitle')}
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={attendanceChartData} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#3f3f46" />
                <XAxis dataKey="day" tick={{ fill: '#a1a1aa', fontSize: 12 }} axisLine={{ stroke: '#52525b' }} tickLine={{ stroke: '#52525b' }} />
                <YAxis allowDecimals={false} tick={{ fill: '#a1a1aa', fontSize: 12 }} axisLine={{ stroke: '#52525b' }} tickLine={{ stroke: '#52525b' }} />
                <Tooltip
                  cursor={{ fill: 'rgba(34,197,94,0.10)' }}
                  contentStyle={{
                    backgroundColor: '#09090b',
                    border: '1px solid #3f3f46',
                    borderRadius: 8,
                    color: '#e4e4e7',
                  }}
                  formatter={(value: number) => [value, t('dashboard.attendance')]}
                />
                <Bar dataKey="count" fill="#22c55e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard
          label={t('dashboard.expiredSubscriptions')}
          value={String(overview.expiredSubscriptionsCount)}
        />
        <StatCard
          label={t('dashboard.totalRevenueAllTime')}
          value={money(revenue.totalRevenueCents)}
        />
      </div>
    </div>
  );
}
