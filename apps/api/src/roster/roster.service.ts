import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AssignmentStatus, GuardStatus, LeaveStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { parseDateOnly, formatDateOnly } from '../common/utils/geo';
import { NotificationsService } from '../notifications/notifications.service';
import { EventsGateway } from '../events/events.gateway';

const assignmentInclude = {
  guard: true,
  site: true,
  shift: true,
  attendance: true,
} as const;

@Injectable()
export class RosterService {
  constructor(
    private prisma: PrismaService,
    private notifications: NotificationsService,
    private events: EventsGateway,
  ) {}

  async findAll(
    tenantId: string,
    filters: {
      startDate?: string;
      endDate?: string;
      siteId?: string;
      guardId?: string;
    },
  ) {
    const where: Prisma.RosterAssignmentWhereInput = { tenantCompanyId: tenantId };
    if (filters.siteId) where.siteId = filters.siteId;
    if (filters.guardId) where.guardId = filters.guardId;
    if (filters.startDate || filters.endDate) {
      where.date = {};
      if (filters.startDate) where.date.gte = parseDateOnly(filters.startDate);
      if (filters.endDate) where.date.lte = parseDateOnly(filters.endDate);
    }
    return this.prisma.rosterAssignment.findMany({
      where,
      include: assignmentInclude,
      orderBy: [{ date: 'asc' }, { siteId: 'asc' }],
    });
  }

  async findOne(tenantId: string, id: string) {
    const a = await this.prisma.rosterAssignment.findFirst({
      where: { id, tenantCompanyId: tenantId },
      include: assignmentInclude,
    });
    if (!a) throw new NotFoundException('Assignment not found');
    return a;
  }

  async create(
    tenantId: string,
    data: {
      guardId?: string | null;
      siteId: string;
      shiftId: string;
      date: string;
    },
  ) {
    const date = parseDateOnly(data.date);
    if (data.guardId) {
      await this.validateGuardAvailable(tenantId, data.guardId, date, data.shiftId);
    }
    const status = data.guardId ? AssignmentStatus.SCHEDULED : AssignmentStatus.OPEN;
    return this.prisma.rosterAssignment.create({
      data: {
        guardId: data.guardId || null,
        siteId: data.siteId,
        shiftId: data.shiftId,
        date,
        status,
        tenantCompanyId: tenantId,
      },
      include: assignmentInclude,
    });
  }

  async update(
    tenantId: string,
    id: string,
    data: Partial<{
      guardId: string | null;
      siteId: string;
      shiftId: string;
      date: string;
      status: AssignmentStatus;
    }>,
  ) {
    const existing = await this.findOne(tenantId, id);
    const date = data.date ? parseDateOnly(data.date) : existing.date;
    const guardId = data.guardId !== undefined ? data.guardId : existing.guardId;

    if (guardId) {
      await this.validateGuardAvailable(
        tenantId,
        guardId,
        date,
        data.shiftId || existing.shiftId,
        id,
      );
    }

    let status = data.status;
    if (!status) {
      if (!guardId) status = AssignmentStatus.OPEN;
      else if (existing.attendance?.clockIn) status = AssignmentStatus.CLOCKED_IN;
      else status = AssignmentStatus.SCHEDULED;
    }

    return this.prisma.rosterAssignment.update({
      where: { id },
      data: {
        ...data,
        date: data.date ? date : undefined,
        status,
      },
      include: assignmentInclude,
    });
  }

  async remove(tenantId: string, id: string) {
    await this.findOne(tenantId, id);
    return this.prisma.rosterAssignment.delete({ where: { id } });
  }

  async bulkCreate(
    tenantId: string,
    items: Array<{
      guardId?: string | null;
      siteId: string;
      shiftId: string;
      date: string;
    }>,
  ) {
    const results: Awaited<ReturnType<RosterService['create']>>[] = [];
    for (const item of items) {
      results.push(await this.create(tenantId, item));
    }
    return results;
  }

  async replaceWithStandby(tenantId: string, assignmentId: string, standbyGuardId: string) {
    const assignment = await this.findOne(tenantId, assignmentId);
    const date = assignment.date;

    await this.validateGuardAvailable(
      tenantId,
      standbyGuardId,
      date,
      assignment.shiftId,
      assignmentId,
    );

    const updated = await this.prisma.rosterAssignment.update({
      where: { id: assignmentId },
      data: {
        guardId: standbyGuardId,
        status: AssignmentStatus.SCHEDULED,
      },
      include: assignmentInclude,
    });

    await this.prisma.standbyEntry.updateMany({
      where: { guardId: standbyGuardId, tenantCompanyId: tenantId },
      data: { status: 'DISPATCHED' },
    });

    const alert = await this.prisma.alert.create({
      data: {
        type: 'REPLACEMENT',
        severity: 'INFO',
        message: `Standby guard assigned to ${assignment.site.clientName}`,
        siteId: assignment.siteId,
        assignmentId,
        tenantCompanyId: tenantId,
      },
    });

    const guard = await this.prisma.guard.findFirst({
      where: { id: standbyGuardId, tenantCompanyId: tenantId },
    });
    let notification: { sent: boolean; channel: string } | undefined;
    if (guard?.phone) {
      const log = await this.notifications.send(
        guard.id,
        guard.phone,
        `Emergency shift at ${assignment.site.clientName}`,
        tenantId,
      );
      notification = { sent: log.sent, channel: log.channel };
    }

    this.events.emitAlert(alert);
    return { ...updated, notification };
  }

  private async validateGuardAvailable(
    tenantId: string,
    guardId: string,
    date: Date,
    shiftId: string,
    excludeAssignmentId?: string,
  ) {
    const guard = await this.prisma.guard.findFirst({
      where: { id: guardId, tenantCompanyId: tenantId },
    });
    if (!guard) throw new NotFoundException('Guard not found');
    if (guard.status === GuardStatus.ON_LEAVE || guard.status === GuardStatus.SUSPENDED) {
      throw new BadRequestException(`Guard ${guard.name} is not available (${guard.status})`);
    }
    if (guard.status === GuardStatus.OFF_DUTY) {
      throw new BadRequestException(`Guard ${guard.name} is off duty`);
    }

    const leave = await this.prisma.leaveRequest.findFirst({
      where: {
        guardId,
        tenantCompanyId: tenantId,
        status: LeaveStatus.APPROVED,
        startDate: { lte: date },
        endDate: { gte: date },
      },
    });
    if (leave) {
      throw new BadRequestException(`Guard ${guard.name} is on approved leave`);
    }

    const conflict = await this.prisma.rosterAssignment.findFirst({
      where: {
        guardId,
        tenantCompanyId: tenantId,
        date,
        shiftId,
        id: excludeAssignmentId ? { not: excludeAssignmentId } : undefined,
      },
    });
    if (conflict) {
      throw new BadRequestException(
        `Guard ${guard.name} already assigned on ${formatDateOnly(date)}`,
      );
    }
  }
}
