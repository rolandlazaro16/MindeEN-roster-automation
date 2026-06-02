import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class MraConfigService {
  constructor(private config: ConfigService) {}

  get nodeEnv() {
    return this.config.get<string>('nodeEnv', 'development');
  }

  get isProduction() {
    return this.nodeEnv === 'production';
  }

  get port() {
    return this.config.get<number>('port', 3001);
  }

  get webOrigin() {
    return this.config.get<string>('webOrigin', 'http://localhost:3000');
  }

  get jwtSecret() {
    const secret = this.config.get<string>('jwt.secret');
    if (!secret && this.isProduction) {
      throw new Error('JWT_SECRET is required in production');
    }
    return secret || 'development-only-secret-not-for-production';
  }

  get jwtExpiresIn() {
    return this.config.get<string>('jwt.expiresIn', '7d');
  }

  get lateThresholdMinutes() {
    return this.config.get<number>('roster.lateThresholdMinutes', 15);
  }

  get overtimeThresholdHours() {
    return this.config.get<number>('roster.overtimeThresholdHours', 8);
  }

  get scheduledShiftHours() {
    return this.config.get<number>('roster.scheduledShiftHours', 8);
  }

  get standbyDefaultRadiusKm() {
    return this.config.get<number>('standby.defaultRadiusKm', 50);
  }

  get notificationProvider() {
    return this.config.get<string>('notifications.provider', 'log');
  }

  get twilio() {
    return this.config.get<{ accountSid?: string; authToken?: string; fromNumber?: string }>(
      'notifications.twilio',
      {},
    );
  }
}
