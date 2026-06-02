export function calculateHours(clockIn: Date, clockOut: Date): number {
  return (clockOut.getTime() - clockIn.getTime()) / (1000 * 60 * 60);
}

export function splitRegularAndOvertime(
  workedHours: number,
  scheduledHours = 8,
  overtimeThreshold = 8,
): { regularHours: number; overtimeHours: number } {
  const regularHours = Math.min(workedHours, scheduledHours);
  const overtimeHours = Math.max(0, workedHours - overtimeThreshold);
  return { regularHours, overtimeHours };
}
