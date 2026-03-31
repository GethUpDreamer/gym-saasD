import React from 'react';

export function BarSeries({
  points,
  heightClass = 'h-32',
}: {
  points: { date: string; count: number }[];
  heightClass?: string;
}) {
  const max = Math.max(...points.map((p) => p.count), 0);
  return (
    <div className={`rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 ${heightClass}`}>
      <div className="mb-3 text-sm font-medium text-zinc-200">Weekly trend</div>
      <div className="flex items-end gap-2 h-[calc(100%-24px)]">
        {points.map((p) => {
          const ratio = max === 0 ? 0 : p.count / max;
          const h = Math.max(6, Math.round(ratio * 100));
          return (
            <div key={p.date} className="flex-1">
              <div
                className="w-full rounded-md bg-accent/80"
                style={{ height: `${h}%` }}
                title={`${p.date}: ${p.count}`}
              />
              <div className="mt-2 text-[10px] text-zinc-500 truncate">{p.date.slice(5)}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

