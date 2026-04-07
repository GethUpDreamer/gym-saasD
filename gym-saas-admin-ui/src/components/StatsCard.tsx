import React from 'react';

export function StatsCard({
  label,
  value,
  hint,
  loading,
  className = '',
}: {
  label: string;
  value?: string;
  hint?: string;
  loading?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`rounded-xl border border-zinc-800 bg-zinc-950/60 p-5 shadow-sm transition-all duration-200 hover:border-zinc-700 hover:shadow-md ${className}`}
    >
      {loading ? (
        <>
          <div className="h-4 w-32 animate-pulse rounded bg-zinc-800/80" />
          <div className="mt-3 h-9 w-24 animate-pulse rounded-md bg-zinc-800/80" />
        </>
      ) : (
        <>
          <div className="text-sm text-zinc-400">{label}</div>
          <div className="mt-2 text-3xl font-semibold tabular-nums text-zinc-100">
            {value ?? '—'}
          </div>
          {hint ? <div className="mt-2 text-xs text-zinc-500">{hint}</div> : null}
        </>
      )}
    </div>
  );
}
