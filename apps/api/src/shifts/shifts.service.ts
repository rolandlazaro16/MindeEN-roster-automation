import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ShiftsService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.shift.findMany({ orderBy: { startTime: 'asc' } });
  }

  findOne(id: string) {
    return this.prisma.shift.findUnique({ where: { id } });
  }

  create(data: { name: string; startTime: string; endTime: string }) {
    return this.prisma.shift.create({
      data: {
        name: data.name,
        startTime: this.normalizeTime(data.startTime),
        endTime: this.normalizeTime(data.endTime),
      },
    });
  }

  async update(id: string, data: Partial<{ name: string; startTime: string; endTime: string }>) {
    await this.ensureExists(id);
    const patch = { ...data };
    if (patch.startTime) patch.startTime = this.normalizeTime(patch.startTime);
    if (patch.endTime) patch.endTime = this.normalizeTime(patch.endTime);
    return this.prisma.shift.update({ where: { id }, data: patch });
  }

  private normalizeTime(value: string): string {
    return value.length >= 5 ? value.slice(0, 5) : value;
  }

  async remove(id: string) {
    await this.ensureExists(id);
    return this.prisma.shift.delete({ where: { id } });
  }

  private async ensureExists(id: string) {
    const s = await this.prisma.shift.findUnique({ where: { id } });
    if (!s) throw new NotFoundException('Shift not found');
    return s;
  }
}
