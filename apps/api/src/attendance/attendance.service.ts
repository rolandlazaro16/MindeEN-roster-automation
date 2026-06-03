import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AssignmentStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { haversineKm } from '../common/utils/geo';
import { calculateHours, splitRegularAndOvertime } from '../common/utils/overtime';
import { MraConfigService } from '../config/mra-config.service';

@Injectable()
export class AttendanceService {
  constructor(
    private prisma: PrismaService,
    private config: MraConfigService,
  ) {}

  async clockIn(tenantId: string, assignmentId: string, lat?: number, lng?: number) {
    const assignment = await this.prisma.rosterAssignment.findFirst({
      where: { id: assignmentId, tenantCompanyId: tenantId },
      include: { site: true, shift: true },
    });
    if (!assignment) throw new NotFoundException('Assignment not found');
    if (!assignment.guardId) {
      throw new BadRequestException('Cannot clock in to open shift');
    }

    let gpsVerified = false;
    if (lat != null && lng != null) {
      const distKm = haversineKm(lat, lng, assignment.site.lat, assignment.site.lng);
      gpsVerified = distKm * 1000 <= assignment.site.geofenceRadiusM;
      if (!gpsVerified) {
        throw new BadRequestException('Outside geofence — clock-in rejected');
      }
    } else if (this.config.isProduction) {
      throw new BadRequestException('GPS coordinates required for clock-in');
    }

    const now = new Date();
    const log = await this.prisma.attendanceLog.upsert({
      where: { assignmentId },
      create: {
        assignmentId,
        clockIn: now,
        gpsVerifiedIn: gpsVerified,
        clockInLat: lat,
        clockInLng: lng,
      },
      update: {
        clockIn: now,
        gpsVerifiedIn: gpsVerified,
        clockInLat: lat,
        clockInLng: lng,
      },
    });

    await this.prisma.rosterAssignment.update({
      where: { id: assignmentId },
      data: { status: AssignmentStatus.CLOCKED_IN },
    });

    return log;
  }

  async clockOut(tenantId: string, assignmentId: string, lat?: number, lng?: number) {
    const log = await this.prisma.attendanceLog.findFirst({
      where: {
        assignmentId,
        assignment: { tenantCompanyId: tenantId },
      },
      include: { assignment: { include: { site: true } } },
    });
    if (!log?.clockIn) throw new BadRequestException('Not clocked in');

    let gpsVerifiedOut = false;
    if (lat != null && lng != null && log.assignment) {
      const site = log.assignment.site;
      const distKm = haversineKm(lat, lng, site.lat, site.lng);
      gpsVerifiedOut = distKm * 1000 <= site.geofenceRadiusM;
    }

    const now = new Date();
    const workedHours = calculateHours(log.clockIn!, now);
    const { regularHours, overtimeHours } = splitRegularAndOvertime(
      workedHours,
      this.config.scheduledShiftHours,
      this.config.overtimeThresholdHours,
    );

    const updated = await this.prisma.attendanceLog.update({
      where: { assignmentId },
      data: {
        clockOut: now,
        gpsVerifiedOut,
        regularHours,
        overtimeHours,
      },
    });

    await this.prisma.rosterAssignment.update({
      where: { id: assignmentId },
      data: { status: AssignmentStatus.COMPLETED },
    });

    return updated;
  }

  findByAssignment(tenantId: string, assignmentId: string) {
    return this.prisma.attendanceLog.findFirst({
      where: {
        assignmentId,
        assignment: { tenantCompanyId: tenantId },
      },
    });
  }
}
