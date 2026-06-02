export default () => ({
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.API_PORT || '3001', 10),
  webOrigin: process.env.WEB_ORIGIN || 'http://localhost:3000',
  databaseUrl: process.env.DATABASE_URL,
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
  roster: {
    lateThresholdMinutes: parseInt(process.env.LATE_THRESHOLD_MINUTES || '15', 10),
    overtimeThresholdHours: parseFloat(process.env.OVERTIME_THRESHOLD_HOURS || '8'),
    scheduledShiftHours: parseFloat(process.env.SCHEDULED_SHIFT_HOURS || '8'),
  },
  standby: {
    defaultRadiusKm: parseFloat(process.env.STANDBY_DEFAULT_RADIUS_KM || '50'),
  },
  notifications: {
    provider: process.env.NOTIFICATION_PROVIDER || 'log',
    twilio: {
      accountSid: process.env.TWILIO_ACCOUNT_SID,
      authToken: process.env.TWILIO_AUTH_TOKEN,
      fromNumber: process.env.TWILIO_FROM_NUMBER,
    },
  },
  seed: {
    enabled: process.env.SEED_DATABASE === 'true',
    sampleData: process.env.SEED_SAMPLE_DATA === 'true',
    adminEmail: process.env.SEED_ADMIN_EMAIL,
    adminPassword: process.env.SEED_ADMIN_PASSWORD,
    adminName: process.env.SEED_ADMIN_NAME || 'System Administrator',
    opsEmail: process.env.SEED_OPS_EMAIL,
    opsPassword: process.env.SEED_OPS_PASSWORD,
    opsName: process.env.SEED_OPS_NAME || 'Operations Manager',
  },
});
