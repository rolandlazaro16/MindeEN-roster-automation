import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { AttendanceService } from './attendance.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { IsNumber, IsOptional, IsUUID } from 'class-validator';
import { UserTenantId } from '../auth/tenant.decorator';

class ClockDto {
  @IsUUID() assignmentId: string;
  @IsOptional() @IsNumber() lat?: number;
  @IsOptional() @IsNumber() lng?: number;
}

@Controller('attendance')
@UseGuards(JwtAuthGuard)
export class AttendanceController {
  constructor(private service: AttendanceService) {}

  @Post('clock-in')
  clockIn(@UserTenantId() tenantId: string, @Body() dto: ClockDto) {
    return this.service.clockIn(tenantId, dto.assignmentId, dto.lat, dto.lng);
  }

  @Post('clock-out')
  clockOut(@UserTenantId() tenantId: string, @Body() dto: ClockDto) {
    return this.service.clockOut(tenantId, dto.assignmentId, dto.lat, dto.lng);
  }

  @Get(':assignmentId')
  findOne(@UserTenantId() tenantId: string, @Param('assignmentId') assignmentId: string) {
    return this.service.findByAssignment(tenantId, assignmentId);
  }
}
