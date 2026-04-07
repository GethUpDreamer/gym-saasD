import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Organization } from '../types/api';

function formatCreatedAt(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return iso;
  }
}

type OrganizationCardProps = {
  organization: Organization;
  onSelect: (org: Organization) => void;
  onToggleStatus: (org: Organization) => void;
  statusBusy?: boolean;
};

export function OrganizationCard({
  organization: org,
  onSelect,
  onToggleStatus,
  statusBusy,
}: OrganizationCardProps) {
  const { t } = useTranslation();
  const active = org.isActive !== false;
  const plan = org.subscriptionPlan ?? 'Free';

  return (
    <div className="group relative">
      <button
        type="button"
        onClick={() => onSelect(org)}
        className="w-full rounded-xl border border-zinc-800 bg-zinc-950/80 p-4 text-left outline-none transition duration-200 hover:scale-[1.02] hover:border-zinc-700 hover:shadow-lg hover:shadow-black/40 focus-visible:ring-2 focus-visible:ring-accent/40"
      >
        <div className="pr-24">
          <div className="flex flex-wrap items-start gap-2">
            <h3 className="text-sm font-semibold text-zinc-100">{org.name}</h3>
            <span
              className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                active
                  ? 'bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30'
                  : 'bg-red-500/15 text-red-300 ring-1 ring-red-500/30'
              }`}
            >
              {active
                ? t('systemOrganizations.badgeActive')
                : t('systemOrganizations.badgeInactive')}
            </span>
          </div>
          <p className="mt-1 truncate text-xs text-zinc-500">{org.slug}</p>
          <div className="mt-3 space-y-1 text-xs text-zinc-400">
            <p>
              <span className="text-zinc-500">
                {t('systemOrganizations.cardCategory')}
              </span>{' '}
              <span className="text-zinc-200">{org.category?.name ?? '—'}</span>
            </p>
            <p>
              <span className="text-zinc-500">
                {t('systemOrganizations.cardPlan')}
              </span>{' '}
              <span className="text-zinc-200">{plan}</span>
            </p>
            <p className="text-zinc-500">
              {t('systemOrganizations.cardCreated', {
                date: formatCreatedAt(org.createdAt),
              })}
            </p>
          </div>
        </div>
      </button>

      <div
        className="absolute right-2 top-2 z-10"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          disabled={statusBusy}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onToggleStatus(org);
          }}
          className="rounded-lg border border-zinc-700 bg-zinc-900/90 px-2.5 py-1.5 text-xs font-medium text-zinc-200 backdrop-blur-sm transition hover:border-zinc-600 hover:bg-zinc-800 disabled:opacity-50"
        >
          {statusBusy
            ? '…'
            : active
              ? t('systemOrganizations.btnDeactivate')
              : t('systemOrganizations.btnActivate')}
        </button>
      </div>
    </div>
  );
}
