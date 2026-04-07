import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DashboardCharts } from '../components/DashboardCharts';
import { OrganizationsToPay } from '../components/OrganizationsToPay';
import { StatsCard } from '../components/StatsCard';
import { getApiErrorMessage } from '../services/api';
import { fetchSystemDashboard } from '../services/system.service';
import type { SystemDashboard } from '../types/api';

function money(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export default function SystemDashboardPage() {
  const { t } = useTranslation();
  const [data, setData] = useState<SystemDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetchSystemDashboard();
        if (!cancelled) setData(res);
      } catch (err) {
        if (!cancelled) {
          setError(getApiErrorMessage(err, 'Failed to load system dashboard.'));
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
      <div className="space-y-8">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <StatsCard key={i} label="-" loading />
          ))}
        </div>
        <div className="h-48 animate-pulse rounded-xl border border-zinc-800 bg-zinc-900/40" />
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

  if (!data) return null;

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <StatsCard
          label={t('systemDashboard.statTotalOrgs')}
          value={String(data.totalOrganizations)}
        />
        <StatsCard
          label={t('systemDashboard.statActiveOrgs')}
          value={String(data.activeOrganizations)}
        />
        <StatsCard
          label={t('systemDashboard.statTotalRevenue')}
          value={money(data.totalRevenueCents)}
        />
        <StatsCard
          label={t('systemDashboard.statExpiredBilling')}
          value={String(data.expiredBillingOrganizations)}
        />
        <StatsCard
          label={t('systemDashboard.statUsers')}
          value={String(data.totalUsers)}
        />
        <StatsCard
          label={t('systemDashboard.statAthletes')}
          value={String(data.totalAthletes)}
        />
      </div>

      <OrganizationsToPay />

      <DashboardCharts />

      <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-zinc-100">
          {t('systemDashboard.recentOrgs')}
        </h3>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {data.recentOrganizations.map((org) => (
            <div
              key={org.id}
              className="rounded-lg border border-zinc-800 bg-zinc-950 p-4 shadow-sm transition-all duration-200 hover:border-zinc-700 hover:shadow-md"
            >
              <div className="text-sm font-semibold text-zinc-100">{org.name}</div>
              <div className="mt-1 text-xs text-zinc-400">{org.slug}</div>
              <div className="mt-3 text-xs text-zinc-500">
                {new Date(org.createdAt).toLocaleString()}
              </div>
            </div>
          ))}
          {data.recentOrganizations.length === 0 ? (
            <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-4 text-sm text-zinc-500">
              {t('systemDashboard.recentEmpty')}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
