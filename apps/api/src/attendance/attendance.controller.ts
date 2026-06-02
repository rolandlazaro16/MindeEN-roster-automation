import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { AttendanceService } from './attendance.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { IsNumber, IsOptional, IsUUID } from 'class-validator';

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
  clockIn(@Body() dto: ClockDto) {
    return this.service.clockIn(dto.assignmentId, dto.lat, dto.lng);
  }

  @Post('clock-out')
  clockOut(@Body() dto: ClockDto) {
    return this.service.clockOut(dto.assignmentId, dto.lat, dto.lng);
  }

  @Get(':assignmentId')
  findOne(@Param('assignmentId') assignmentId: string) {
    return this.service.findByAssignment(assignmentId);
  }
}
