import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AssignmentStatus } from '@prisma/client';
import { RosterService } from './roster.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

class AssignmentDto {
  @IsOptional() @IsUUID() guardId?: string | null;
  @IsUUID() siteId: string;
  @IsUUID() shiftId: string;
  @IsString() @Matches(/^\d{4}-\d{2}-\d{2}$/) date: string;
}

class BulkDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AssignmentDto)
  items: AssignmentDto[];
}

class ReplaceDto {
  @IsUUID() standbyGuardId: string;
}

import { UserTenantId } from '../auth/tenant.decorator';

@Controller('roster/assignments')
@UseGuards(JwtAuthGuard)
export class RosterController {
  constructor(private service: RosterService) {}

  @Get()
  findAll(
    @UserTenantId() tenantId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('siteId') siteId?: string,
    @Query('guardId') guardId?: string,
  ) {
    return this.service.findAll(tenantId, { startDate, endDate, siteId, guardId });
  }

  @Get(':id')
  findOne(@UserTenantId() tenantId: string, @Param('id') id: string) {
    return this.service.findOne(tenantId, id);
  }

  @Post()
  create(@UserTenantId() tenantId: string, @Body() dto: AssignmentDto) {
    return this.service.create(tenantId, dto);
  }

  @Post('bulk')
  bulk(@UserTenantId() tenantId: string, @Body() dto: BulkDto) {
    return this.service.bulkCreate(tenantId, dto.items);
  }

  @Patch(':id')
  update(
    @UserTenantId() tenantId: string,
    @Param('id') id: string,
    @Body()
    dto: Partial<AssignmentDto & { status: AssignmentStatus }>,
  ) {
    return this.service.update(tenantId, id, dto);
  }

  @Post(':id/replace')
  replace(
    @UserTenantId() tenantId: string,
    @Param('id') id: string,
    @Body() dto: ReplaceDto,
  ) {
    return this.service.replaceWithStandby(tenantId, id, dto.standbyGuardId);
  }

  @Delete(':id')
  remove(@UserTenantId() tenantId: string, @Param('id') id: string) {
    return this.service.remove(tenantId, id);
  }
}
