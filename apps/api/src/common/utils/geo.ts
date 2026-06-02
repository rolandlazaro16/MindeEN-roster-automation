export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function parseDateOnly(dateStr: string): Date {
  const d = new Date(dateStr + 'T00:00:00.000Z');
  return d;
}

export function formatDateOnly(d: Date): string {
  return d.toISOString().split('T')[0];
}

export function shiftStartOnDate(date: Date, startTime: string): Date {
  const [h, m] = startTime.split(':').map(Number);
  const result = new Date(date);
  result.setUTCHours(h, m, 0, 0);
  return result;
}
