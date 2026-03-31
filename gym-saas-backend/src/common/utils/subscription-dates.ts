/** Inclusive end date: membership covers `durationInDays` calendar days starting `startDate`. */
export function computeInclusiveEndDate(
  startDate: string,
  durationInDays: number,
): string {
  const d = new Date(`${startDate}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + durationInDays - 1);
  return d.toISOString().slice(0, 10);
}

export function utcTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}
