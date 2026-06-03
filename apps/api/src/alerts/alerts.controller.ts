import { Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { AlertsService } from './alerts.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UserTenantId } from '../auth/tenant.decorator';

@Controller('alerts')
@UseGuards(JwtAuthGuard)
export class AlertsController {
  constructor(private service: AlertsService) {}

  @Get()
  findAll(@UserTenantId() tenantId: string, @Query('live') live?: string) {
    return this.service.findAll(tenantId, live === 'true');
  }

  @Patch(':id/resolve')
  resolve(@UserTenantId() tenantId: string, @Param('id') id: string) {
    return this.service.resolve(tenantId, id);
  }
}
