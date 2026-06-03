import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { parseDateOnly } from '../common/utils/geo';

@Injectable()
export class ReportsService {
  constructor(private prisma: PrismaService) {}

  async attendanceReport(tenantId: string, startDate: string, endDate: string, guardId?: string) {
    const logs = await this.prisma.attendanceLog.findMany({
      where: {
        assignment: {
          tenantCompanyId: tenantId,
          date: {
            gte: parseDateOnly(startDate),
            lte: parseDateOnly(endDate),
          },
          ...(guardId ? { guardId } : {}),
        },
      },
      include: {
        assignment: {
          include: { guard: true, site: true, shift: true },
        },
      },
      orderBy: { clockIn: 'desc' },
    });

    return logs.map((l) => ({
      guardName: l.assignment.guard?.name ?? 'Unassigned',
      site: l.assignment.site.clientName,
      shift: l.assignment.shift.name,
      date: l.assignment.date.toISOString().split('T')[0],
      clockIn: l.clockIn,
      clockOut: l.clockOut,
      gpsVerifiedIn: l.gpsVerifiedIn,
      gpsVerifiedOut: l.gpsVerifiedOut,
      regularHours: l.regularHours,
      overtimeHours: l.overtimeHours,
    }));
  }

  async timesheets(tenantId: string, startDate: string, endDate: string) {
    const rows = await this.attendanceReport(tenantId, startDate, endDate);
    const byGuard: Record<
      string,
      { guardName: string; regularHours: number; overtimeHours: number; shifts: number }
    > = {};

    for (const r of rows) {
      if (!byGuard[r.guardName]) {
        byGuard[r.guardName] = {
          guardName: r.guardName,
          regularHours: 0,
          overtimeHours: 0,
          shifts: 0,
        };
      }
      byGuard[r.guardName].regularHours += r.regularHours;
      byGuard[r.guardName].overtimeHours += r.overtimeHours;
      byGuard[r.guardName].shifts += 1;
    }

    return Object.values(byGuard);
  }

  toCsv(rows: Record<string, unknown>[]): string {
    if (!rows.length) return '';
    const headers = Object.keys(rows[0]);
    const lines = [
      headers.join(','),
      ...rows.map((r) =>
        headers
          .map((h) => {
            const v = r[h];
            const s = v == null ? '' : String(v);
            return s.includes(',') ? `"${s.replace(/"/g, '""')}"` : s;
          })
          .join(','),
      ),
    ];
    return lines.join('\n');
  }
}
