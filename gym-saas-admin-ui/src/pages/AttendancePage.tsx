import React, { useEffect, useMemo, useState } from 'react';
import { fetchAthletes } from '../services/athletes.service';
import { api } from '../services/api';
import type { Attendance, Athlete } from '../types/api';

export default function AttendancePage() {
  const [athletes, setAthletes] = useState<Athlete[]>([]);
  const [today, setToday] = useState<Attendance[]>([]);
  const [athleteId, setAthleteId] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setActionError(null);
      try {
        const [athleteList, tRes] = await Promise.all([
          fetchAthletes(),
          api.get<Attendance[]>('/attendance/today'),
        ]);
        setAthletes(athleteList);
        setToday(tRes.data);
        if (!athleteId && athleteList[0]) setAthleteId(athleteList[0].id);
      } finally {
        setLoading(false);
      }
    }
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function refreshToday() {
    const res = await api.get<Attendance[]>('/attendance/today');
    setToday(res.data);
  }

  async function checkIn() {
    setActionError(null);
    try {
      await api.post('/attendance/check-in', { athleteId });
      await refreshToday();
    } catch {
      setActionError('Check-in failed. Athlete may not have an ACTIVE subscription, or already checked in today.');
    }
  }

  async function checkOut(recordId: string) {
    setActionError(null);
    try {
      await api.patch(`/attendance/${recordId}/check-out`, {});
      await refreshToday();
    } catch {
      setActionError('Check-out failed. This record may already be checked out.');
    }
  }

  const athletesById = useMemo(() => new Map(athletes.map((a) => [a.id, a])), [athletes]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-zinc-100">Attendance</h2>
          <p className="mt-1 text-sm text-zinc-400">Check-in members (requires active subscription).</p>
        </div>

        <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center md:w-auto">
          <select
            value={athleteId}
            onChange={(e) => setAthleteId(e.target.value)}
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2"
          >
            {athletes.map((a) => (
              <option key={a.id} value={a.id} className="bg-zinc-900">
                {a.firstName} {a.lastName}
              </option>
            ))}
          </select>
          <button
            onClick={checkIn}
            disabled={!athleteId}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-zinc-950 hover:brightness-110 disabled:opacity-60"
          >
            Check-in
          </button>
        </div>
      </div>

      {actionError ? (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">{actionError}</div>
      ) : null}

      {loading ? (
        <div className="text-zinc-300">Loading...</div>
      ) : (
        <div className="overflow-auto rounded-xl border border-zinc-800">
          <table className="min-w-full text-sm">
            <thead className="bg-zinc-900 text-xs uppercase text-zinc-400">
              <tr>
                <th className="px-4 py-3 text-left">Member</th>
                <th className="px-4 py-3 text-left">Check-in</th>
                <th className="px-4 py-3 text-left">Check-out</th>
                <th className="px-4 py-3 text-left">Action</th>
              </tr>
            </thead>
            <tbody>
              {today.map((r) => {
                const name =
                  `${r.athlete.firstName} ${r.athlete.lastName}`;
                const checkedOut = Boolean(r.checkOutTime);
                return (
                  <tr key={r.id} className="border-t border-zinc-800/60 bg-zinc-950">
                    <td className="px-4 py-3 text-zinc-100">{name}</td>
                    <td className="px-4 py-3 text-zinc-300">{new Date(r.checkInTime).toLocaleString()}</td>
                    <td className="px-4 py-3 text-zinc-300">
                      {r.checkOutTime ? new Date(r.checkOutTime).toLocaleString() : '—'}
                    </td>
                    <td className="px-4 py-3">
                      {checkedOut ? (
                        <span className="text-xs text-zinc-500">Checked out</span>
                      ) : (
                        <button
                          onClick={() => checkOut(r.id)}
                          className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-semibold text-zinc-100 hover:bg-zinc-900"
                        >
                          Check-out
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {today.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-zinc-500">
                    No attendance records today.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

