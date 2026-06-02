import { Injectable, NotFoundException } from '@nestjs/common';
import { StandbyStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { haversineKm, parseDateOnly } from '../common/utils/geo';

@Injectable()
export class StandbyService {
  constructor(private prisma: PrismaService) {}

  async findNearby(siteId: string, radiusKm = 50, date?: string) {
    const site = await this.prisma.site.findUnique({ where: { id: siteId } });
    if (!site) throw new NotFoundException('Site not found');

    const targetDate = date ? parseDateOnly(date) : new Date();

    const standby = await this.prisma.standbyEntry.findMany({
      where: { status: StandbyStatus.AVAILABLE },
      include: { guard: true },
    });

    const assignedToday = await this.prisma.rosterAssignment.findMany({
      where: { date: targetDate, guardId: { not: null } },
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

  findAll() {
    return this.prisma.standbyEntry.findMany({
      include: { guard: true },
      orderBy: { updatedAt: 'desc' },
    });
  }
}
