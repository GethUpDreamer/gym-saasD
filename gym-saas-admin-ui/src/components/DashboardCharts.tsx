import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getApiErrorMessage } from '../services/api';
import { fetchSystemCharts } from '../services/system.service';
import type { SystemChartRange, SystemCharts } from '../types/api';

const PIE_COLORS = ['#22c55e', '#71717a'];

function formatAxisLabel(label: string, range: SystemChartRange): string {
  if (range === '12m') {
    const [y, m] = label.split('-').map(Number);
    if (!y || !m) return label;
    return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString(undefined, {
      month: 'short',
      year: '2-digit',
    });
  }
  return new Date(`${label}T00:00:00.000Z`).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

const tooltipStyle = {
  backgroundColor: '#09090b',
  border: '1px solid #3f3f46',
  borderRadius: 8,
  color: '#e4e4e7',
};

export function DashboardCharts({ className = '' }: { className?: string }) {
  const { t } = useTranslation();
  const [range, setRange] = useState<SystemChartRange>('30d');
  const [data, setData] = useState<SystemCharts | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const charts = await fetchSystemCharts(range);
        if (!cancelled) setData(charts);
      } catch (err) {
        if (!cancelled) {
          setError(getApiErrorMessage(err, t('systemDashboard.chartLoadError')));
          setData(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [range, t]);

  const revenueData = useMemo(() => {
    if (!data) return [];
    return data.revenueSeries.map((p) => ({
      label: formatAxisLabel(p.label, range),
      revenue: Number((p.revenueCents / 100).toFixed(2)),
    }));
  }, [data, range]);

  const growthData = useMemo(() => {
    if (!data) return [];
    return data.organizationsGrowthSeries.map((p) => ({
      label: formatAxisLabel(p.label, range),
      count: p.count,
    }));
  }, [data, range]);

  const pieData = useMemo(() => {
    if (!data) return [];
    return [
      { name: t('systemDashboard.pieActive'), value: data.activeVsInactive.active },
      {
        name: t('systemDashboard.pieInactive'),
        value: data.activeVsInactive.inactive,
      },
    ];
  }, [data, t]);

  const rangeButtons: { key: SystemChartRange; labelKey: string }[] = [
    { key: '7d', labelKey: 'systemDashboard.range7d' },
    { key: '30d', labelKey: 'systemDashboard.range30d' },
    { key: '12m', labelKey: 'systemDashboard.range12m' },
  ];

  const pieTotal = data
    ? data.activeVsInactive.active + data.activeVsInactive.inactive
    : 0;

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap items-center gap-2">
        {rangeButtons.map((b) => (
          <button
            key={b.key}
            type="button"
            onClick={() => setRange(b.key)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              range === b.key
                ? 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-500/40'
                : 'border border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
            }`}
          >
            {t(b.labelKey)}
          </button>
        ))}
      </div>

      {error ? (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className={`h-72 animate-pulse rounded-xl border border-zinc-800 bg-zinc-900/40 ${
                i === 3 ? 'xl:col-span-2' : ''
              }`}
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 shadow-sm transition-shadow hover:shadow-md sm:p-5">
            <div className="mb-4 text-sm font-semibold text-zinc-100">
              {t('systemDashboard.chartRevenue')}
            </div>
            <div className="h-64 w-full min-h-[16rem]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={revenueData}
                  margin={{ top: 8, right: 8, left: -8, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#3f3f46" />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#a1a1aa', fontSize: 11 }}
                    axisLine={{ stroke: '#52525b' }}
                    tickLine={{ stroke: '#52525b' }}
                    interval="preserveStartEnd"
                    minTickGap={8}
                  />
                  <YAxis
                    tick={{ fill: '#a1a1aa', fontSize: 12 }}
                    axisLine={{ stroke: '#52525b' }}
                    tickLine={{ stroke: '#52525b' }}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(245,158,11,0.08)' }}
                    contentStyle={tooltipStyle}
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

          <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 shadow-sm transition-shadow hover:shadow-md sm:p-5">
            <div className="mb-4 text-sm font-semibold text-zinc-100">
              {t('systemDashboard.chartOrgGrowth')}
            </div>
            <div className="h-64 w-full min-h-[16rem]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={growthData}
                  margin={{ top: 8, right: 8, left: -8, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#3f3f46" />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#a1a1aa', fontSize: 11 }}
                    axisLine={{ stroke: '#52525b' }}
                    tickLine={{ stroke: '#52525b' }}
                    interval="preserveStartEnd"
                    minTickGap={8}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: '#a1a1aa', fontSize: 12 }}
                    axisLine={{ stroke: '#52525b' }}
                    tickLine={{ stroke: '#52525b' }}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(59,130,246,0.08)' }}
                    contentStyle={tooltipStyle}
                    formatter={(value: number) => [
                      value,
                      t('systemDashboard.orgCountLabel'),
                    ]}
                  />
                  <Bar dataKey="count" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 shadow-sm transition-shadow hover:shadow-md sm:p-5 xl:col-span-2">
            <div className="mb-4 text-sm font-semibold text-zinc-100">
              {t('systemDashboard.chartActiveVsInactive')}
            </div>
            <div className="mx-auto h-72 w-full max-w-md min-h-[18rem]">
              {pieTotal === 0 ? (
                <p className="flex h-full items-center justify-center text-sm text-zinc-500">
                  {t('systemDashboard.pieEmpty')}
                </p>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={88}
                      paddingAngle={2}
                    >
                      {pieData.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend
                      wrapperStyle={{ color: '#a1a1aa', fontSize: 12 }}
                      formatter={(value) => (
                        <span className="text-zinc-300">{value}</span>
                      )}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
