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
import { GuardStatus } from '@prisma/client';
import { GuardsService } from './guards.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { IsArray, IsEnum, IsOptional, IsString, MinLength } from 'class-validator';

class CreateGuardDto {
  @IsString() @MinLength(2) name: string;
  @IsOptional() @IsString() phone?: string;
  @IsOptional() @IsString() email?: string;
  @IsString() rank: string;
  @IsOptional() @IsArray() qualifications?: string[];
  @IsOptional() @IsEnum(GuardStatus) status?: GuardStatus;
}

import { UserTenantId } from '../auth/tenant.decorator';

@Controller('guards')
@UseGuards(JwtAuthGuard)
export class GuardsController {
  constructor(private service: GuardsService) {}

  @Get()
  findAll(
    @UserTenantId() tenantId: string,
    @Query('status') status?: GuardStatus,
    @Query('rank') rank?: string,
  ) {
    return this.service.findAll(tenantId, { status, rank });
  }

  @Get(':id')
  findOne(@UserTenantId() tenantId: string, @Param('id') id: string) {
    return this.service.findOne(tenantId, id);
  }

  @Post()
  create(@UserTenantId() tenantId: string, @Body() dto: CreateGuardDto) {
    return this.service.create(tenantId, dto);
  }

  @Patch(':id')
  update(
    @UserTenantId() tenantId: string,
    @Param('id') id: string,
    @Body() dto: Partial<CreateGuardDto>,
  ) {
    return this.service.update(tenantId, id, dto);
  }

  @Delete(':id')
  remove(@UserTenantId() tenantId: string, @Param('id') id: string) {
    return this.service.remove(tenantId, id);
  }
}
