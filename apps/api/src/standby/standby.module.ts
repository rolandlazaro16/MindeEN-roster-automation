import { Module } from '@nestjs/common';
import { StandbyService } from './standby.service';
import { StandbyController } from './standby.controller';

@Module({
  controllers: [StandbyController],
  providers: [StandbyService],
})
export class StandbyModule {}
