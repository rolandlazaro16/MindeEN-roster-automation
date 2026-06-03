import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { MraConfigModule } from './config/config.module';
import { PrismaModule } from './prisma/prisma.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { GuardsModule } from './guards/guards.module';
import { SitesModule } from './sites/sites.module';
import { ShiftsModule } from './shifts/shifts.module';
import { RosterModule } from './roster/roster.module';
import { AttendanceModule } from './attendance/attendance.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { AlertsModule } from './alerts/alerts.module';
import { StandbyModule } from './standby/standby.module';
import { ReportsModule } from './reports/reports.module';
import { AutomationModule } from './automation/automation.module';
import { EventsModule } from './events/events.module';
import { NotificationsModule } from './notifications/notifications.module';
import { SuperModule } from './super/super.module';

@Module({
  imports: [
    MraConfigModule,
    ScheduleModule.forRoot(),
    UsersModule,
    PrismaModule,
    AuthModule,
    GuardsModule,
    SitesModule,
    ShiftsModule,
    RosterModule,
    AttendanceModule,
    DashboardModule,
    AlertsModule,
    StandbyModule,
    ReportsModule,
    AutomationModule,
    EventsModule,
    NotificationsModule,
    SuperModule,
  ],
})
export class AppModule {}
