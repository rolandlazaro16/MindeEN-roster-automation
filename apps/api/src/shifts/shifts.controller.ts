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
import { ShiftsService } from './shifts.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { IsString, Matches, MinLength } from 'class-validator';

class CreateShiftDto {
  @IsString() @MinLength(1) name: string;
  @IsString() @Matches(/^\d{2}:\d{2}$/) startTime: string;
  @IsString() @Matches(/^\d{2}:\d{2}$/) endTime: string;
}

import { UserTenantId } from '../auth/tenant.decorator';

@Controller('shifts')
@UseGuards(JwtAuthGuard)
export class ShiftsController {
  constructor(private service: ShiftsService) {}

  @Get()
  findAll(@UserTenantId() tenantId: string) {
    return this.service.findAll(tenantId);
  }

  @Get(':id')
  findOne(@UserTenantId() tenantId: string, @Param('id') id: string) {
    return this.service.findOne(tenantId, id);
  }

  @Post()
  create(@UserTenantId() tenantId: string, @Body() dto: CreateShiftDto) {
    return this.service.create(tenantId, dto);
  }

  @Patch(':id')
  update(
    @UserTenantId() tenantId: string,
    @Param('id') id: string,
    @Body() dto: Partial<CreateShiftDto>,
  ) {
    return this.service.update(tenantId, id, dto);
  }

  @Delete(':id')
  remove(@UserTenantId() tenantId: string, @Param('id') id: string) {
    return this.service.remove(tenantId, id);
  }
}
