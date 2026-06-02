import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SitesService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.site.findMany({ orderBy: { clientName: 'asc' } });
  }

  findOne(id: string) {
    return this.prisma.site.findUnique({ where: { id } });
  }

  create(data: {
    clientName: string;
    address?: string;
    lat: number;
    lng: number;
    geofenceRadiusM?: number;
    guardsPerShift?: number;
  }) {
    return this.prisma.site.create({ data });
  }

  async update(id: string, data: Partial<{
    clientName: string;
    address: string;
    lat: number;
    lng: number;
    geofenceRadiusM: number;
    guardsPerShift: number;
  }>) {
    await this.ensureExists(id);
    return this.prisma.site.update({ where: { id }, data });
  }

  async remove(id: string) {
    await this.ensureExists(id);
    return this.prisma.site.delete({ where: { id } });
  }

  private async ensureExists(id: string) {
    const s = await this.prisma.site.findUnique({ where: { id } });
    if (!s) throw new NotFoundException('Site not found');
    return s;
  }
}
