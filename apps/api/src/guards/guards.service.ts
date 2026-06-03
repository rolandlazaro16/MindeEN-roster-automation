import { Injectable, NotFoundException } from '@nestjs/common';
import { GuardStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class GuardsService {
  constructor(private prisma: PrismaService) {}

  findAll(tenantId: string, filters?: { status?: GuardStatus; rank?: string }) {
    const where: Prisma.GuardWhereInput = { tenantCompanyId: tenantId };
    if (filters?.status) where.status = filters.status;
    if (filters?.rank) where.rank = { contains: filters.rank };
    return this.prisma.guard.findMany({
      where,
      orderBy: { name: 'asc' },
      include: { standbyEntries: true },
    });
  }

  async findOne(tenantId: string, id: string) {
    const g = await this.prisma.guard.findFirst({
      where: { id, tenantCompanyId: tenantId },
      include: { leaveRequests: true, standbyEntries: true },
    });
    if (!g) throw new NotFoundException('Guard not found');
    return g;
  }

  async create(tenantId: string, data: any) {
    const guard = await this.prisma.guard.create({
      data: { ...data, tenantCompanyId: tenantId },
    });
    await this.prisma.standbyEntry.create({
      data: { guardId: guard.id, tenantCompanyId: tenantId },
    });
    return guard;
  }

  async update(tenantId: string, id: string, data: any) {
    await this.ensureExists(tenantId, id);
    return this.prisma.guard.update({
      where: { id },
      data,
    });
  }

  async remove(tenantId: string, id: string) {
    await this.ensureExists(tenantId, id);
    return this.prisma.guard.delete({ where: { id } });
  }

  private async ensureExists(tenantId: string, id: string) {
    const g = await this.prisma.guard.findFirst({
      where: { id, tenantCompanyId: tenantId },
    });
    if (!g) throw new NotFoundException('Guard not found');
    return g;
  }
}
