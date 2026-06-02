import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AlertsService {
  constructor(private prisma: PrismaService) {}

  findAll(live?: boolean) {
    return this.prisma.alert.findMany({
      where: live ? { resolved: false } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: { site: true, assignment: { include: { guard: true } } },
    });
  }

  resolve(id: string) {
    return this.prisma.alert.update({
      where: { id },
      data: { resolved: true },
    });
  }
}
