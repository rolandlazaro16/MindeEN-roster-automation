import { Injectable, NotFoundException } from '@nestjs/common';
import { GuardStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class GuardsService {
  constructor(private prisma: PrismaService) {}

  findAll(filters?: { status?: GuardStatus; rank?: string }) {
    const where: Prisma.GuardWhereInput = {};
    if (filters?.status) where.status = filters.status;
    if (filters?.rank) where.rank = { contains: filters.rank };
    return this.prisma.guard.findMany({
      where,
      orderBy: { name: 'asc' },
      include: { standbyEntries: true },
    });
  }

  findOne(id: string) {
    return this.prisma.guard.findUnique({
      where: { id },
      include: { leaveRequests: true, standbyEntries: true },
    });
  }

  async create(data: Prisma.GuardCreateInput) {
    const guard = await this.prisma.guard.create({ data });
    await this.prisma.standbyEntry.create({
      data: { guardId: guard.id },
    });
    return guard;
  }

  async update(id: string, data: Prisma.GuardUpdateInput) {
    await this.ensureExists(id);
    return this.prisma.guard.update({ where: { id }, data });
  }

  async remove(id: string) {
    await this.ensureExists(id);
    return this.prisma.guard.delete({ where: { id } });
  }

  private async ensureExists(id: string) {
    const g = await this.prisma.guard.findUnique({ where: { id } });
    if (!g) throw new NotFoundException('Guard not found');
    return g;
  }
}
