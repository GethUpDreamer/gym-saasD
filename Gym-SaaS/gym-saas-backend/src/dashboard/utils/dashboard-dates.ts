/** UTC calendar date `YYYY-MM-DD`. */
export function utcTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

export function addUtcDays(isoDate: string, delta: number): string {
  const d = new Date(`${isoDate}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

/** First day of the UTC month containing `isoDate`. */
export function startOfUtcMonth(isoDate: string): string {
  const [y, m] = isoDate.split('-');
  return `${y}-${m}-01`;
}

/** Monday of the ISO week (UTC) containing `isoDate`. */
export function startOfUtcIsoWeekMonday(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00.000Z`);
  const dow = d.getUTCDay();
  const fromMonday = dow === 0 ? 6 : dow - 1;
  d.setUTCDate(d.getUTCDate() - fromMonday);
  return d.toISOString().slice(0, 10);
}
