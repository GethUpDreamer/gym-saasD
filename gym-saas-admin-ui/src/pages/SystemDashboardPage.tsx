import React, { useEffect, useState } from 'react';
import { getApiErrorMessage } from '../services/api';
import { fetchSystemDashboard } from '../services/system.service';
import type { SystemDashboard } from '../types/api';
import { StatCard } from '../components/StatCard';

function money(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export default function SystemDashboardPage() {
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
  if (!data) return null;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Organizations" value={String(data.totalOrganizations)} />
        <StatCard label="Users" value={String(data.totalUsers)} />
        <StatCard label="Athletes (all orgs)" value={String(data.totalAthletes)} />
        <StatCard label="Global revenue" value={money(data.totalRevenueCents)} />
      </div>

      <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-5">
        <h3 className="text-sm font-semibold text-zinc-100">Recent Organizations</h3>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {data.recentOrganizations.map((org) => (
            <div
              key={org.id}
              className="rounded-lg border border-zinc-800 bg-zinc-950 p-4"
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
              No organizations yet.
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

