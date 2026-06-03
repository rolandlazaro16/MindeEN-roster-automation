import { Injectable, NotFoundException } from '@nestjs/common';
import { StandbyStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { haversineKm, parseDateOnly } from '../common/utils/geo';

@Injectable()
export class StandbyService {
  constructor(private prisma: PrismaService) {}

  async findNearby(tenantId: string, siteId: string, radiusKm = 50, date?: string) {
    const site = await this.prisma.site.findFirst({
      where: { id: siteId, tenantCompanyId: tenantId },
    });
    if (!site) throw new NotFoundException('Site not found');

    const targetDate = date ? parseDateOnly(date) : new Date();

    const standby = await this.prisma.standbyEntry.findMany({
      where: { status: StandbyStatus.AVAILABLE, tenantCompanyId: tenantId },
      include: { guard: true },
    });

    const assignedToday = await this.prisma.rosterAssignment.findMany({
      where: { date: targetDate, guardId: { not: null }, tenantCompanyId: tenantId },
      select: { guardId: true },
    });
    const assignedIds = new Set(assignedToday.map((a) => a.guardId));

    const results = standby
      .filter((s) => s.guard.status === 'ACTIVE' && !assignedIds.has(s.guardId))
      .map((s) => {
        const lat = s.lastLat ?? s.guard.lastLat ?? site.lat;
        const lng = s.lastLng ?? s.guard.lastLng ?? site.lng;
        const distanceKm = haversineKm(lat, lng, site.lat, site.lng);
        return {
          guard: s.guard,
          standbyEntry: s,
          distanceKm: Math.round(distanceKm * 100) / 100,
        };
      })
      .filter((r) => r.distanceKm <= radiusKm)
      .sort((a, b) => a.distanceKm - b.distanceKm);

    return results;
  }

  findAll(tenantId: string) {
    return this.prisma.standbyEntry.findMany({
      where: { tenantCompanyId: tenantId },
      include: { guard: true },
      orderBy: { updatedAt: 'desc' },
    });
  }
}
