/** Status colors aligned with tailwind theme (globals.css) */
export function statusColor(status: string, hasClockIn?: boolean): string {
  if (status === 'CLOCKED_IN' || status === 'COMPLETED') return 'var(--roster-success)';
  if (status === 'OPEN' || status === 'LATE' || status === 'NO_SHOW') return 'var(--roster-danger)';
  if (status === 'SCHEDULED' && !hasClockIn) return 'var(--roster-warn)';
  return 'var(--roster-primary)';
}
