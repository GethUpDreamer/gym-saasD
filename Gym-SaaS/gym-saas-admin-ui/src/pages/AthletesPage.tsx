import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/auth-context';
import {
  fetchAthletes,
  fetchAthletesDuePayments,
} from '../services/athletes.service';
import { getApiErrorMessage } from '../services/api';
import type { Athlete, AthleteDuePayment } from '../types/api';
import { AddAthleteModal } from '../components/AddAthleteModal';
import { useTranslation } from 'react-i18next';
import { utcCalendarDaysUntilDue } from '../utils/due-payment';

type ListFilter = 'all' | 'active' | 'due';

function filterFromSearchParams(sp: URLSearchParams): ListFilter {
  const f = sp.get('filter');
  if (f === 'due' || f === 'active') return f;
  return 'all';
}

export default function AthletesPage() {
  const { t } = useTranslation();
  const { hasRole } = useAuth();
  const canCreate = hasRole('ADMIN') || hasRole('COACH');
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const listFilter = useMemo(
    () => filterFromSearchParams(searchParams),
    [searchParams],
  );

  const [athletes, setAthletes] = useState<Athlete[]>([]);
  const [dueRows, setDueRows] = useState<AthleteDuePayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [query, setQuery] = useState('');

  const setListFilter = (f: ListFilter) => {
    if (f === 'all') {
      setSearchParams({});
    } else {
      setSearchParams({ filter: f });
    }
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (listFilter === 'due') {
        const list = await fetchAthletesDuePayments();
        setDueRows(list);
        setAthletes([]);
      } else {
        setDueRows([]);
        const list = await fetchAthletes(
          listFilter === 'active' ? 'active' : undefined,
        );
        setAthletes(list);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, t('athletesPage.loadError')));
    } finally {
      setLoading(false);
    }
  }, [listFilter, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const filteredAthletes = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return athletes;
    return athletes.filter((a) =>
      `${a.firstName} ${a.lastName}`.toLowerCase().includes(q),
    );
  }, [athletes, query]);

  const filteredDue = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return dueRows;
    return dueRows.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q),
    );
  }, [dueRows, query]);

  const filterBtnClass = (active: boolean) =>
    [
      'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
      active
        ? 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-500/40'
        : 'border border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200',
    ].join(' ');

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2 sm:w-72"
            placeholder={t('athletesPage.searchPlaceholder')}
          />
          {canCreate ? (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-zinc-950 hover:brightness-110"
            >
              {t('athletesPage.addAthlete')}
            </button>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={filterBtnClass(listFilter === 'all')}
          onClick={() => setListFilter('all')}
        >
          {t('athletesPage.filterAll')}
        </button>
        <button
          type="button"
          className={filterBtnClass(listFilter === 'active')}
          onClick={() => setListFilter('active')}
        >
          {t('athletesPage.filterActive')}
        </button>
        <button
          type="button"
          className={filterBtnClass(listFilter === 'due')}
          onClick={() => setListFilter('due')}
        >
          {t('athletesPage.filterDue')}
        </button>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-red-200">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="space-y-2">
          <div className="h-10 animate-pulse rounded-lg bg-zinc-900/60" />
          <div className="h-48 animate-pulse rounded-xl border border-zinc-800 bg-zinc-900/40" />
        </div>
      ) : listFilter === 'due' ? (
        <div className="overflow-auto rounded-xl border border-zinc-800">
          <table className="min-w-full text-sm">
            <thead className="bg-zinc-900 text-xs uppercase text-zinc-400">
              <tr>
                <th className="px-4 py-3 text-left">{t('athletesPage.colName')}</th>
                <th className="px-4 py-3 text-left">{t('athletesPage.colPhone')}</th>
                <th className="px-4 py-3 text-left">
                  {t('athletesPage.colNextPayment')}
                </th>
                <th className="px-4 py-3 text-left">{t('athletesPage.colPayment')}</th>
              </tr>
            </thead>
            <tbody>
              {filteredDue.map((r) => {
                const delta = utcCalendarDaysUntilDue(r.subscriptionEndDate);
                const relative =
                  r.status === 'EXPIRED'
                    ? delta < 0
                      ? t('dashboard.dueRelativeOverdue', { count: Math.abs(delta) })
                      : t('dashboard.duePassed')
                    : delta === 0
                      ? t('dashboard.dueRelativeToday')
                      : t('dashboard.dueRelativeSoon', { count: delta });
                return (
                  <tr
                    key={r.athleteId}
                    className="cursor-pointer border-t border-zinc-800/60 bg-zinc-950 hover:bg-zinc-900/80"
                    onClick={() => navigate(`/athletes/${r.athleteId}`)}
                  >
                    <td className="px-4 py-3 font-medium text-zinc-100">{r.name}</td>
                    <td className="px-4 py-3 text-zinc-300">{r.phone}</td>
                    <td className="px-4 py-3 text-zinc-300">
                      <div className="tabular-nums">
                        {new Date(`${r.subscriptionEndDate}T12:00:00.000Z`).toLocaleDateString()}
                      </div>
                      <div className="mt-0.5 text-xs text-zinc-500">{relative}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={
                          r.status === 'EXPIRED'
                            ? 'rounded-full bg-red-500/15 px-2 py-0.5 text-xs font-medium text-red-300'
                            : 'rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-200'
                        }
                      >
                        {r.status === 'EXPIRED'
                          ? t('dashboard.paymentStatusExpired')
                          : t('dashboard.paymentStatusExpiringSoon')}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {filteredDue.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-zinc-500">
                    {t('athletesPage.emptyDue')}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-auto rounded-xl border border-zinc-800">
          <table className="min-w-full text-sm">
            <thead className="bg-zinc-900 text-xs uppercase text-zinc-400">
              <tr>
                <th className="px-4 py-3 text-left">{t('athletesPage.colName')}</th>
                <th className="px-4 py-3 text-left">{t('athletesPage.colPhone')}</th>
                <th className="px-4 py-3 text-left">{t('athletesPage.colCategory')}</th>
                <th className="px-4 py-3 text-left">{t('athletesPage.colStatus')}</th>
              </tr>
            </thead>
            <tbody>
              {filteredAthletes.map((a) => (
                <tr
                  key={a.id}
                  className="cursor-pointer border-t border-zinc-800/60 bg-zinc-950 hover:bg-zinc-900/80"
                  onClick={() => navigate(`/athletes/${a.id}`)}
                >
                  <td className="px-4 py-3 font-medium text-zinc-100">
                    {a.firstName} {a.lastName}
                  </td>
                  <td className="px-4 py-3 text-zinc-300">{a.phone}</td>
                  <td className="px-4 py-3 text-zinc-300">{a.category}</td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        a.status === 'ACTIVE'
                          ? 'rounded-full bg-soft/15 px-2 py-0.5 text-xs font-medium text-soft'
                          : 'rounded-full bg-zinc-800 px-2 py-0.5 text-xs font-medium text-zinc-400'
                      }
                    >
                      {a.status}
                    </span>
                  </td>
                </tr>
              ))}
              {filteredAthletes.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-zinc-500">
                    {t('athletesPage.empty')}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      )}

      <AddAthleteModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={() => void load()}
      />
    </div>
  );
}
