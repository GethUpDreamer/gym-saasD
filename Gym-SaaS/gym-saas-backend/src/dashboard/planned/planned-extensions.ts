/**
 * Dashboard follow-ups:
 * - Charts: reuse `weeklyAttendanceTrend` / add revenue-by-day series for front-end graphs.
 * - Exports: CSV/PDF/XLSX builders + async job queue for large orgs.
 */

export const DASHBOARD_EXPORT_FORMATS = ['csv', 'xlsx', 'pdf'] as const;
