import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { getApiErrorMessage } from '../services/api';
import { fetchAthletesDuePayments } from '../services/athletes.service';
import type { AthleteDuePayment } from '../types/api';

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
        <div className="mt-4 space-y-2">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-11 animate-pulse rounded-lg bg-zinc-900/80"
            />
          ))}
        </div>
      ) : preview.length === 0 ? (
        <p className="mt-4 text-sm text-zinc-500">{t('dashboard.noDueAthletes')}</p>
      ) : (
        <ul className="mt-4 divide-y divide-zinc-800/80">
          {preview.map((row) => (
            <li key={row.athleteId}>
              <button
                type="button"
                onClick={() => navigate(`/athletes/${row.athleteId}`)}
                className="flex w-full items-center justify-between gap-3 rounded-lg py-2.5 text-left transition-colors hover:bg-zinc-900/50"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-zinc-100">
                    {row.name}
                  </div>
                  <div className="mt-0.5 text-xs tabular-nums text-zinc-500">
                    {t('dashboard.subscriptionEnds')}:{' '}
                    {new Date(`${row.subscriptionEndDate}T12:00:00.000Z`).toLocaleDateString()}
                  </div>
                </div>
                <span
                  className={
                    row.status === 'EXPIRED'
                      ? 'shrink-0 rounded-full bg-red-500/15 px-2 py-0.5 text-xs font-medium text-red-300'
                      : 'shrink-0 rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-200'
                  }
                >
                  {row.status === 'EXPIRED'
                    ? t('dashboard.paymentStatusExpired')
                    : t('dashboard.paymentStatusExpiringSoon')}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
