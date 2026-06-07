import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { getApiErrorMessage } from '../services/api';
import { fetchOrganizations } from '../services/organizationService';
import type { Organization } from '../types/api';

function platformBillingRowStatus(
  endDate: string,
): 'expired' | 'expiring_soon' {
  const today = new Date().toISOString().slice(0, 10);
  const end = endDate.slice(0, 10);
  if (end < today) return 'expired';
  return 'expiring_soon';
}

export function OrganizationsToPay({
  onOrganizationClick,
}: {
  onOrganizationClick?: (org: Organization) => void;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [items, setItems] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchOrganizations(undefined, 'expiring');
      setItems(data);
    } catch (err) {
      setError(
        getApiErrorMessage(err, t('systemDashboard.orgsToPayLoadError')),
      );
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleRowClick = (org: Organization) => {
    if (onOrganizationClick) {
      onOrganizationClick(org);
      return;
    }
    navigate('/system/organizations', {
      state: { highlightOrganizationId: org.id },
    });
  };

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="text-sm font-semibold text-zinc-100">
          {t('systemDashboard.orgsToPay')}
        </h3>
      </div>

      {error ? (
        <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="mt-4 space-y-2">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-12 animate-pulse rounded-lg bg-zinc-900/80"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="mt-4 text-sm text-zinc-500">
          {t('systemDashboard.emptyOrgsToPay')}
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-800 text-xs text-zinc-500">
                <th className="pb-2 pr-4 font-medium">
                  {t('systemDashboard.colName')}
                </th>
                <th className="pb-2 pr-4 font-medium">
                  {t('systemDashboard.colPlan')}
                </th>
                <th className="pb-2 pr-4 font-medium">
                  {t('systemDashboard.colEndDate')}
                </th>
                <th className="pb-2 pr-4 font-medium">
                  {t('systemDashboard.colStatus')}
                </th>
                <th className="pb-2 font-medium text-right">
                  {t('systemDashboard.colActions')}
                </th>
              </tr>
            </thead>
            <tbody className="text-zinc-300">
              {items.map((org) => {
                const end = org.subscriptionEndDate ?? '';
                const status = end
                  ? platformBillingRowStatus(end)
                  : 'expiring_soon';
                return (
                  <tr
                    key={org.id}
                    className="cursor-pointer border-b border-zinc-800/80 transition-colors last:border-0 hover:bg-zinc-900/40"
                    onClick={() => handleRowClick(org)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleRowClick(org);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                  >
                    <td className="py-3 pr-4 font-medium text-zinc-100">
                      {org.name}
                    </td>
                    <td className="py-3 pr-4">
                      {org.subscriptionPlan?.trim() || '—'}
                    </td>
                    <td className="py-3 pr-4 tabular-nums text-zinc-400">
                      {end
                        ? new Date(`${end}T12:00:00.000Z`).toLocaleDateString()
                        : '—'}
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={
                          status === 'expired'
                            ? 'inline-flex rounded-full bg-red-500/15 px-2 py-0.5 text-xs font-medium text-red-300'
                            : 'inline-flex rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-200'
                        }
                      >
                        {status === 'expired'
                          ? t('systemDashboard.statusExpired')
                          : t('systemDashboard.statusExpiringSoon')}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-400 opacity-60 cursor-not-allowed"
                        disabled
                        title={t('systemDashboard.renewSoon')}
                        onClick={(e) => e.stopPropagation()}
                      >
                        {t('systemDashboard.renew')}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
