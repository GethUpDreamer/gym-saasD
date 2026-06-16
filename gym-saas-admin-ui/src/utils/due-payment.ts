/** UTC today as YYYY-MM-DD (aligns with backend `utcTodayDateString`). */
export function utcTodayYmd(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Signed calendar-day difference from today (UTC) to `dueYmd`: negative = overdue. */
export function utcCalendarDaysUntilDue(dueYmd: string): number {
  const today = utcTodayYmd();
  const parse = (s: string) => {
    const [y, m, d] = s.slice(0, 10).split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((parse(dueYmd) - parse(today)) / 86400000);
}

/** Matches backend due-payments: overdue or within 5 UTC calendar days. */
export type AthletePaymentDueStatus = 'EXPIRED' | 'EXPIRING_SOON';

export function athletePaymentDueStatus(
  dueYmd: string,
): AthletePaymentDueStatus | null {
  const days = utcCalendarDaysUntilDue(dueYmd);
  if (days < 0) return 'EXPIRED';
  if (days <= 5) return 'EXPIRING_SOON';
  return null;
}
