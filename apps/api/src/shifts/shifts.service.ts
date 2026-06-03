import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ShiftsService {
  constructor(private prisma: PrismaService) {}

  findAll(tenantId: string) {
    return this.prisma.shift.findMany({
      where: { tenantCompanyId: tenantId },
      orderBy: { startTime: 'asc' },
    });
  }

  async findOne(tenantId: string, id: string) {
    const s = await this.prisma.shift.findFirst({
      where: { id, tenantCompanyId: tenantId },
    });
    if (!s) throw new NotFoundException('Shift not found');
    return s;
  }

  create(tenantId: string, data: { name: string; startTime: string; endTime: string }) {
    return this.prisma.shift.create({
      data: {
        name: data.name,
        startTime: this.normalizeTime(data.startTime),
        endTime: this.normalizeTime(data.endTime),
        tenantCompanyId: tenantId,
      },
    });
  }

  async update(
    tenantId: string,
    id: string,
    data: Partial<{ name: string; startTime: string; endTime: string }>,
  ) {
    await this.ensureExists(tenantId, id);
    const patch = { ...data };
    if (patch.startTime) patch.startTime = this.normalizeTime(patch.startTime);
    if (patch.endTime) patch.endTime = this.normalizeTime(patch.endTime);
    return this.prisma.shift.update({ where: { id }, data: patch });
  }

  private normalizeTime(value: string): string {
    return value.length >= 5 ? value.slice(0, 5) : value;
  }

  async remove(tenantId: string, id: string) {
    await this.ensureExists(tenantId, id);
    return this.prisma.shift.delete({ where: { id } });
  }

  private async ensureExists(tenantId: string, id: string) {
    const s = await this.prisma.shift.findFirst({
      where: { id, tenantCompanyId: tenantId },
    });
    if (!s) throw new NotFoundException('Shift not found');
    return s;
  }
}
