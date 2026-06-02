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

  async findAll(filters: {
    startDate?: string;
    endDate?: string;
    siteId?: string;
    guardId?: string;
  }) {
    const where: Prisma.RosterAssignmentWhereInput = {};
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

  async findOne(id: string) {
    const a = await this.prisma.rosterAssignment.findUnique({
      where: { id },
      include: assignmentInclude,
    });
    if (!a) throw new NotFoundException('Assignment not found');
    return a;
  }

  async create(data: {
    guardId?: string | null;
    siteId: string;
    shiftId: string;
    date: string;
  }) {
    const date = parseDateOnly(data.date);
    if (data.guardId) {
      await this.validateGuardAvailable(data.guardId, date, data.shiftId);
    }
    const status = data.guardId ? AssignmentStatus.SCHEDULED : AssignmentStatus.OPEN;
    return this.prisma.rosterAssignment.create({
      data: {
        guardId: data.guardId || null,
        siteId: data.siteId,
        shiftId: data.shiftId,
        date,
        status,
      },
      include: assignmentInclude,
    });
  }

  async update(
    id: string,
    data: Partial<{
      guardId: string | null;
      siteId: string;
      shiftId: string;
      date: string;
      status: AssignmentStatus;
    }>,
  ) {
    const existing = await this.findOne(id);
    const date = data.date ? parseDateOnly(data.date) : existing.date;
    const guardId = data.guardId !== undefined ? data.guardId : existing.guardId;

    if (guardId) {
      await this.validateGuardAvailable(guardId, date, data.shiftId || existing.shiftId, id);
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

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.rosterAssignment.delete({ where: { id } });
  }

  async bulkCreate(
    items: Array<{
      guardId?: string | null;
      siteId: string;
      shiftId: string;
      date: string;
    }>,
  ) {
    const results: Awaited<ReturnType<RosterService['create']>>[] = [];
    for (const item of items) {
      results.push(await this.create(item));
    }
    return results;
  }

  async replaceWithStandby(assignmentId: string, standbyGuardId: string) {
    const assignment = await this.findOne(assignmentId);
    const date = assignment.date;

    await this.validateGuardAvailable(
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
      where: { guardId: standbyGuardId },
      data: { status: 'DISPATCHED' },
    });

    const alert = await this.prisma.alert.create({
      data: {
        type: 'REPLACEMENT',
        severity: 'INFO',
        message: `Standby guard assigned to ${assignment.site.clientName}`,
        siteId: assignment.siteId,
        assignmentId,
      },
    });

    const guard = await this.prisma.guard.findUnique({ where: { id: standbyGuardId } });
    let notification: { sent: boolean; channel: string } | undefined;
    if (guard?.phone) {
      const log = await this.notifications.send(
        guard.id,
        guard.phone,
        `Emergency shift at ${assignment.site.clientName}`,
      );
      notification = { sent: log.sent, channel: log.channel };
    }

    this.events.emitAlert(alert);
    return { ...updated, notification };
  }

  private async validateGuardAvailable(
    guardId: string,
    date: Date,
    shiftId: string,
    excludeAssignmentId?: string,
  ) {
    const guard = await this.prisma.guard.findUnique({ where: { id: guardId } });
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
        date,
        shiftId,
        id: excludeAssignmentId ? { not: excludeAssignmentId } : undefined,
      },
    });
    if (conflict) {
      throw new BadRequestException(`Guard ${guard.name} already assigned on ${formatDateOnly(date)}`);
    }
  }
}
