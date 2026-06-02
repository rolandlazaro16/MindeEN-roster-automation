import { Injectable } from '@nestjs/common';
import { AssignmentStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { formatDateOnly } from '../common/utils/geo';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async getSummary() {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    const [
      guardsOnDuty,
      activeSites,
      lateCount,
      openShifts,
      totalGuards,
      weekAssignments,
    ] = await Promise.all([
      this.prisma.rosterAssignment.count({
        where: { date: today, status: AssignmentStatus.CLOCKED_IN },
      }),
      this.prisma.site.count(),
      this.prisma.rosterAssignment.count({
        where: { date: today, status: { in: [AssignmentStatus.LATE, AssignmentStatus.NO_SHOW] } },
      }),
      this.prisma.rosterAssignment.count({
        where: { date: today, status: AssignmentStatus.OPEN },
      }),
      this.prisma.guard.count({ where: { status: 'ACTIVE' } }),
      this.getWeeklyAttendance(),
    ]);

    return {
      guardsOnDuty,
      activeSites,
      lateCount,
      openShifts,
      totalGuards,
      weekAttendance: weekAssignments,
    };
  }

  private async getWeeklyAttendance() {
    const start = new Date();
    start.setUTCHours(0, 0, 0, 0);
    start.setUTCDate(start.getUTCDate() - 6);

    const assignments = await this.prisma.rosterAssignment.findMany({
      where: { date: { gte: start } },
      include: { attendance: true },
    });

    const byDay: Record<string, { scheduled: number; attended: number }> = {};
    for (let i = 0; i < 7; i++) {
      const d = new Date(start);
      d.setUTCDate(d.getUTCDate() + i);
      const key = formatDateOnly(d);
      byDay[key] = { scheduled: 0, attended: 0 };
    }

    for (const a of assignments) {
      const key = formatDateOnly(a.date);
      if (!byDay[key]) continue;
      if (a.guardId) byDay[key].scheduled++;
      if (a.attendance?.clockIn) byDay[key].attended++;
    }

    return Object.entries(byDay).map(([date, v]) => ({
      date,
      rate: v.scheduled > 0 ? Math.round((v.attended / v.scheduled) * 100) : 0,
      scheduled: v.scheduled,
      attended: v.attended,
    }));
  }
}
