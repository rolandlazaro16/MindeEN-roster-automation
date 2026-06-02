import { Logger } from '@nestjs/common';
import { MraConfigService } from '../config/mra-config.service';

export interface NotificationSendResult {
  sent: boolean;
  channel: string;
  error?: string;
}

export async function dispatchNotification(
  config: MraConfigService,
  phone: string,
  message: string,
): Promise<NotificationSendResult> {
  const provider = config.notificationProvider;
  const logger = new Logger('NotificationProvider');

  if (provider === 'none') {
    return { sent: false, channel: 'none' };
  }

  if (provider === 'twilio') {
    const { accountSid, authToken, fromNumber } = config.twilio;
    if (!accountSid || !authToken || !fromNumber) {
      return {
        sent: false,
        channel: 'twilio',
        error: 'Twilio credentials not configured',
      };
    }
    try {
      const auth = Buffer.from(`${accountSid}:${authToken}`).toString('base64');
      const body = new URLSearchParams({ To: phone, From: fromNumber, Body: message });
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body,
        },
      );
      if (!res.ok) {
        const errText = await res.text();
        return { sent: false, channel: 'twilio', error: errText };
      }
      return { sent: true, channel: 'twilio' };
    } catch (e) {
      return {
        sent: false,
        channel: 'twilio',
        error: e instanceof Error ? e.message : 'Twilio request failed',
      };
    }
  }

  if (provider === 'log') {
    if (config.isProduction) {
      logger.warn('NOTIFICATION_PROVIDER=log in production; set twilio or none');
    }
    logger.log(`SMS to ${phone}: ${message}`);
    return { sent: true, channel: 'log' };
  }

  return { sent: false, channel: provider, error: 'Unknown notification provider' };
}
