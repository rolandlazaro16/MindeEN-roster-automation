import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SitesService {
  constructor(private prisma: PrismaService) {}

  findAll(tenantId: string) {
    return this.prisma.site.findMany({
      where: { tenantCompanyId: tenantId },
      orderBy: { clientName: 'asc' },
    });
  }

  async findOne(tenantId: string, id: string) {
    const s = await this.prisma.site.findFirst({
      where: { id, tenantCompanyId: tenantId },
    });
    if (!s) throw new NotFoundException('Site not found');
    return s;
  }

  create(tenantId: string, data: any) {
    return this.prisma.site.create({
      data: { ...data, tenantCompanyId: tenantId },
    });
  }

  async update(tenantId: string, id: string, data: any) {
    await this.ensureExists(tenantId, id);
    return this.prisma.site.update({ where: { id }, data });
  }

  async remove(tenantId: string, id: string) {
    await this.ensureExists(tenantId, id);
    return this.prisma.site.delete({ where: { id } });
  }

  private async ensureExists(tenantId: string, id: string) {
    const s = await this.prisma.site.findFirst({
      where: { id, tenantCompanyId: tenantId },
    });
    if (!s) throw new NotFoundException('Site not found');
    return s;
  }
}
