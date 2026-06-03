import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AlertsService {
  constructor(private prisma: PrismaService) {}

  findAll(tenantId: string, live?: boolean) {
    return this.prisma.alert.findMany({
      where: {
        tenantCompanyId: tenantId,
        ...(live ? { resolved: false } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: { site: true, assignment: { include: { guard: true } } },
    });
  }

  async resolve(tenantId: string, id: string) {
    const alert = await this.prisma.alert.findFirst({
      where: { id, tenantCompanyId: tenantId },
    });
    if (!alert) throw new NotFoundException('Alert not found');

    return this.prisma.alert.update({
      where: { id },
      data: { resolved: true },
    });
  }
}
