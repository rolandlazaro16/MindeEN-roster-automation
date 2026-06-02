import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { StandbyService } from './standby.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { MraConfigService } from '../config/mra-config.service';

@Controller('standby')
@UseGuards(JwtAuthGuard)
export class StandbyController {
  constructor(
    private service: StandbyService,
    private config: MraConfigService,
  ) {}

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Get('nearby')
  nearby(
    @Query('siteId') siteId: string,
    @Query('radiusKm') radiusKm?: string,
    @Query('date') date?: string,
  ) {
    const radius = radiusKm ? Number(radiusKm) : this.config.standbyDefaultRadiusKm;
    return this.service.findNearby(siteId, radius, date);
  }
}
