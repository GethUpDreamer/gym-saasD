import React from 'react';

const inputClass =
  'w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2';
const dateInputClass = `${inputClass} min-h-[2.5rem] [color-scheme:dark] [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:rounded [&::-webkit-calendar-picker-indicator]:p-0.5 [&::-webkit-calendar-picker-indicator]:opacity-70 [&::-webkit-calendar-picker-indicator]:invert [&::-webkit-calendar-picker-indicator]:hover:opacity-100`;

type Props = {
  title: string;
  months: number;
  paid: string;
  paymentDate: string;
  start: string;
  end: string;
  note: string;
  monthlyTotal: number;
  saving: boolean;
  onMonthsChange: (months: number) => void;
  onPaidChange: (value: string) => void;
  onPaymentDateChange: (value: string) => void;
  onStartChange: (value: string) => void;
  onEndChange: (value: string) => void;
  onNoteChange: (value: string) => void;
  onSubmit: () => void;
  submitLabel?: string;
};

export function ManualCashPaymentForm({
  title,
  months,
  paid,
  paymentDate,
  start,
  end,
  note,
  monthlyTotal,
  saving,
  onMonthsChange,
  onPaidChange,
  onPaymentDateChange,
  onStartChange,
  onEndChange,
  onNoteChange,
  onSubmit,
  submitLabel = 'Record cash payment',
}: Props) {
  const suggestedTotal =
    monthlyTotal > 0 ? (monthlyTotal * months).toFixed(2) : null;

  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-950/80 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="text-sm font-medium text-zinc-200">{title}</div>
          <p className="mt-0.5 text-xs text-zinc-500">
            Record an in-person cash payment received by the gym.
          </p>
        </div>
        <span className="rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-0.5 text-xs font-medium text-zinc-300">
          Cash
        </span>
      </div>

      {monthlyTotal > 0 ? (
        <p className="mt-2 text-xs text-zinc-500">
          Monthly total: ${monthlyTotal.toFixed(2)}
          {suggestedTotal ? (
            <span className="text-zinc-400">
              {' '}
              · Suggested for {months} mo: ${suggestedTotal}
            </span>
          ) : null}
        </p>
      ) : null}

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs text-zinc-500">Months covered</label>
          <input
            type="number"
            min={1}
            step={1}
            value={months}
            onChange={(e) =>
              onMonthsChange(Math.max(1, Number.parseInt(e.target.value, 10) || 1))
            }
            className={inputClass}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-zinc-500">Amount received ($)</label>
          <input
            type="number"
            min={0}
            step="0.01"
            value={paid}
            onChange={(e) => onPaidChange(e.target.value)}
            placeholder={suggestedTotal ?? '0.00'}
            className={inputClass}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-zinc-500">Payment date</label>
          <input
            type="date"
            value={paymentDate}
            onChange={(e) => onPaymentDateChange(e.target.value)}
            className={dateInputClass}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-zinc-500">Period start</label>
          <input
            type="date"
            value={start}
            onChange={(e) => onStartChange(e.target.value)}
            className={dateInputClass}
          />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs text-zinc-500">
            Period end / next payment (optional)
          </label>
          <input
            type="date"
            value={end}
            onChange={(e) => onEndChange(e.target.value)}
            className={dateInputClass}
          />
          <p className="mt-1 text-xs text-zinc-600">
            Leave empty to derive the end date from months covered.
          </p>
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs text-zinc-500">Note (optional)</label>
          <input
            type="text"
            value={note}
            onChange={(e) => onNoteChange(e.target.value)}
            placeholder="e.g. paid at front desk"
            maxLength={1000}
            className={inputClass}
          />
        </div>
      </div>

      <button
        type="button"
        disabled={saving}
        onClick={onSubmit}
        className="mt-4 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-zinc-950 hover:brightness-110 disabled:opacity-50"
      >
        {saving ? 'Saving…' : submitLabel}
      </button>
    </div>
  );
}
