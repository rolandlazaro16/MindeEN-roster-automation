import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { SitesService } from './sites.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { IsInt, IsNumber, IsOptional, IsString, Min, MinLength } from 'class-validator';

class CreateSiteDto {
  @IsString() @MinLength(2) clientName: string;
  @IsOptional() @IsString() address?: string;
  @IsNumber() lat: number;
  @IsNumber() lng: number;
  @IsOptional() @IsInt() @Min(1) geofenceRadiusM?: number;
  @IsOptional() @IsInt() @Min(1) guardsPerShift?: number;
}

import { UserTenantId } from '../auth/tenant.decorator';

@Controller('sites')
@UseGuards(JwtAuthGuard)
export class SitesController {
  constructor(private service: SitesService) {}

  @Get()
  findAll(@UserTenantId() tenantId: string) {
    return this.service.findAll(tenantId);
  }

  @Get(':id')
  findOne(@UserTenantId() tenantId: string, @Param('id') id: string) {
    return this.service.findOne(tenantId, id);
  }

  @Post()
  create(@UserTenantId() tenantId: string, @Body() dto: CreateSiteDto) {
    return this.service.create(tenantId, dto);
  }

  @Patch(':id')
  update(
    @UserTenantId() tenantId: string,
    @Param('id') id: string,
    @Body() dto: Partial<CreateSiteDto>,
  ) {
    return this.service.update(tenantId, id, dto);
  }

  @Delete(':id')
  remove(@UserTenantId() tenantId: string, @Param('id') id: string) {
    return this.service.remove(tenantId, id);
  }
}
