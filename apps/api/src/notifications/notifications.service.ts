import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MraConfigService } from '../config/mra-config.service';
import { dispatchNotification } from './notification.providers';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private prisma: PrismaService,
    private config: MraConfigService,
  ) {}

  async send(guardId: string, phone: string, message: string, tenantId?: string) {
    if (!phone?.trim()) {
      this.logger.warn(`No phone number for guard ${guardId}; notification skipped`);
      return this.prisma.notificationLog.create({
        data: { guardId, channel: 'skipped', message, sent: false, tenantCompanyId: tenantId },
      });
    }

    const result = await dispatchNotification(this.config, phone, message);
    if (result.error) {
      this.logger.error(`Notification failed (${result.channel}): ${result.error}`);
    }

    return this.prisma.notificationLog.create({
      data: {
        guardId,
        channel: result.channel,
        message,
        sent: result.sent,
        tenantCompanyId: tenantId,
      },
    });
  }
}
