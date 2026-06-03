import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { AssignmentStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { shiftStartOnDate } from '../common/utils/geo';
import { EventsGateway } from '../events/events.gateway';
import { MraConfigService } from '../config/mra-config.service';

@Injectable()
export class AutomationService {
  private readonly logger = new Logger(AutomationService.name);

  constructor(
    private prisma: PrismaService,
    private events: EventsGateway,
    private config: MraConfigService,
  ) {}

  @Cron(CronExpression.EVERY_5_MINUTES)
  async checkLateGuards() {
    const lateMinutes = this.config.lateThresholdMinutes;
    const now = new Date();
    const today = new Date(now);
    today.setUTCHours(0, 0, 0, 0);

    const assignments = await this.prisma.rosterAssignment.findMany({
      where: {
        date: { lte: today },
        guardId: { not: null },
        status: { in: [AssignmentStatus.SCHEDULED, AssignmentStatus.LATE] },
      },
      include: { shift: true, guard: true, site: true, attendance: true },
    });

    const updatedTenants = new Set<string>();

    for (const a of assignments) {
      if (a.attendance?.clockIn) continue;
      if (!a.guard) continue;

      const shiftStart = shiftStartOnDate(a.date, a.shift.startTime);
      const lateThreshold = new Date(shiftStart.getTime() + lateMinutes * 60 * 1000);

      if (now < lateThreshold) continue;

      if (a.status !== AssignmentStatus.LATE) {
        await this.prisma.rosterAssignment.update({
          where: { id: a.id },
          data: { status: AssignmentStatus.LATE },
        });
        if (a.tenantCompanyId) updatedTenants.add(a.tenantCompanyId);
      }

      const existing = await this.prisma.alert.findFirst({
        where: { assignmentId: a.id, type: 'LATE', resolved: false },
      });

      if (!existing) {
        const alert = await this.prisma.alert.create({
          data: {
            type: 'LATE',
            severity: 'WARNING',
            message: `Guard ${a.guard.name} is late at ${a.site.clientName} (${a.shift.name})`,
            siteId: a.siteId,
            assignmentId: a.id,
            tenantCompanyId: a.tenantCompanyId,
          },
        });
        this.events.emitAlert(alert);
        this.logger.warn(alert.message);
        if (a.tenantCompanyId) updatedTenants.add(a.tenantCompanyId);
      }
    }

    for (const tenantId of updatedTenants) {
      this.events.emitDashboardUpdate({ refreshedAt: now.toISOString(), tenantCompanyId: tenantId });
    }
  }
}
