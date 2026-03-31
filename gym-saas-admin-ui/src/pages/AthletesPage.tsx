import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/auth-context';
import { fetchAthletes } from '../services/athletes.service';
import { getApiErrorMessage } from '../services/api';
import type { Athlete } from '../types/api';
import { AddAthleteModal } from '../components/AddAthleteModal';

export default function AthletesPage() {
  const { hasRole } = useAuth();
  const canCreate = hasRole('ADMIN') || hasRole('COACH');
  const navigate = useNavigate();

  const [items, setItems] = useState<Athlete[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [query, setQuery] = useState('');
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((a) =>
      `${a.firstName} ${a.lastName}`.toLowerCase().includes(q),
    );
  }, [items, query]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchAthletes();
      setItems(list);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load athletes.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-zinc-100">Athletes</h2>
          <p className="mt-1 text-sm text-zinc-400">Members roster (tenant-scoped).</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2 sm:w-72"
            placeholder="Search by name..."
          />
          {canCreate ? (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-zinc-950 hover:brightness-110"
            >
              Add athlete
            </button>
          ) : null}
        </div>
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
      ) : (
        <div className="overflow-auto rounded-xl border border-zinc-800">
          <table className="min-w-full text-sm">
            <thead className="bg-zinc-900 text-xs uppercase text-zinc-400">
              <tr>
                <th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">Phone</th>
                <th className="px-4 py-3 text-left">Category</th>
                <th className="px-4 py-3 text-left">Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a) => (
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
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-zinc-500">
                    No athletes found.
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
