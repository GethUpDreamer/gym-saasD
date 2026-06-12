import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { getApiErrorMessage } from '../services/api';
import { fetchAthletesDuePayments } from '../services/athletes.service';
import type { AthleteDuePayment } from '../types/api';
import { utcCalendarDaysUntilDue } from '../utils/due-payment';

const PREVIEW_LIMIT = 5;

export function AthletesToPayCard() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [items, setItems] = useState<AthleteDuePayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAthletesDuePayments();
      setItems(data);
    } catch (err) {
      setError(getApiErrorMessage(err, t('dashboard.athletesToPayLoadError')));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  const preview = items.slice(0, PREVIEW_LIMIT);

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <h3 className="text-sm font-semibold text-zinc-100">
          {t('dashboard.athletesToPay')}
        </h3>
        <button
          type="button"
          onClick={() => navigate('/org/athletes?filter=due')}
          className="shrink-0 rounded-lg border border-zinc-700 bg-zinc-900/50 px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-accent/40 hover:bg-zinc-800"
        >
          {t('dashboard.viewAll')}
        </button>
      </div>

      {error ? (
        <div className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="mt-4 flex flex-nowrap items-start gap-2 overflow-x-auto pb-1">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-24 w-36 shrink-0 animate-pulse rounded-lg border border-zinc-800/80 bg-zinc-900/80"
            />
          ))}
        </div>
      ) : preview.length === 0 ? (
        <p className="mt-4 text-sm text-zinc-500">{t('dashboard.noDueAthletes')}</p>
      ) : (
        <ul className="mt-4 flex flex-nowrap items-start gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:thin] [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-zinc-700 [&::-webkit-scrollbar-track]:bg-transparent">
          {preview.map((row) => {
            const delta = utcCalendarDaysUntilDue(row.subscriptionEndDate);
            const relative =
              row.status === 'EXPIRED'
                ? delta < 0
                  ? t('dashboard.dueRelativeOverdue', { count: Math.abs(delta) })
                  : t('dashboard.duePassed')
                : delta === 0
                  ? t('dashboard.dueRelativeToday')
                  : t('dashboard.dueRelativeSoon', { count: delta });
            return (
              <li key={row.athleteId} className="shrink-0">
                <button
                  type="button"
                  onClick={() => navigate(`/athletes/${row.athleteId}`)}
                  className="flex w-40 max-w-[11rem] flex-col items-stretch gap-2 rounded-lg border border-zinc-800/90 bg-zinc-900/40 p-2.5 text-left transition-colors hover:border-zinc-600 hover:bg-zinc-900/70 sm:w-44 sm:max-w-none"
                >
                  <div className="min-w-0">
                    <div className="line-clamp-2 text-xs font-semibold leading-tight text-zinc-100">
                      {row.name}
                    </div>
                    <div className="mt-1.5 text-[10px] tabular-nums leading-snug text-zinc-500">
                      {t('dashboard.nextPayment')}:{' '}
                      {new Date(`${row.subscriptionEndDate}T12:00:00.000Z`).toLocaleDateString()}
                    </div>
                    <div className="mt-1 line-clamp-2 text-[10px] leading-snug text-zinc-600">
                      {relative}
                    </div>
                  </div>
                  <span
                    className={
                      row.status === 'EXPIRED'
                        ? 'self-start rounded-full bg-red-500/15 px-1.5 py-0.5 text-[10px] font-medium text-red-300'
                        : 'self-start rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-200'
                    }
                  >
                    {row.status === 'EXPIRED'
                      ? t('dashboard.paymentStatusExpired')
                      : t('dashboard.paymentStatusExpiringSoon')}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
