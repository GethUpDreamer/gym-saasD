import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import type { Subscription } from '../types/api';

export default function SubscriptionsPage() {
  const [items, setItems] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await api.get<Subscription[]>('/subscriptions');
        setItems(res.data);
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  if (loading) return <div className="text-zinc-300">Loading...</div>;

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-zinc-100">Subscriptions</h2>
        <p className="mt-1 text-sm text-zinc-400">Active & historical membership subscriptions.</p>
      </div>

      <div className="overflow-auto rounded-xl border border-zinc-800">
        <table className="min-w-full text-sm">
          <thead className="bg-zinc-900 text-xs uppercase text-zinc-400">
            <tr>
              <th className="px-4 py-3 text-left">Athlete</th>
              <th className="px-4 py-3 text-left">Plan</th>
              <th className="px-4 py-3 text-left">Start</th>
              <th className="px-4 py-3 text-left">End</th>
              <th className="px-4 py-3 text-left">Status</th>
            </tr>
          </thead>
          <tbody>
            {items.map((s) => (
              <tr key={s.id} className="border-t border-zinc-800/60 bg-zinc-950">
                <td className="px-4 py-3 text-zinc-100">
                  {s.athlete.firstName} {s.athlete.lastName}
                </td>
                <td className="px-4 py-3 text-zinc-300">{s.plan.name}</td>
                <td className="px-4 py-3 text-zinc-300">{s.startDate}</td>
                <td className="px-4 py-3 text-zinc-300">{s.endDate}</td>
                <td className="px-4 py-3 text-zinc-300">{s.status}</td>
              </tr>
            ))}
            {items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-zinc-500">
                  No subscriptions found.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}

