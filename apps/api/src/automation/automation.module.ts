import { Module } from '@nestjs/common';
import { AutomationService } from './automation.service';
import { EventsModule } from '../events/events.module';

@Module({
  imports: [EventsModule],
  providers: [AutomationService],
})
export class AutomationModule {}
