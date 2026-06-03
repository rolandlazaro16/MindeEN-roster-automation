import {
  BadRequestException,
  Controller,
  Get,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import { IsOptional, IsString, Matches } from 'class-validator';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UserTenantId } from '../auth/tenant.decorator';

class ReportQueryDto {
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  startDate: string;

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  endDate: string;

  @IsOptional()
  @IsString()
  guardId?: string;

  @IsOptional()
  @IsString()
  format?: string;
}

@Controller('reports')
@UseGuards(JwtAuthGuard)
export class ReportsController {
  constructor(private service: ReportsService) {}

  private validateRange(startDate?: string, endDate?: string) {
    if (!startDate || !endDate) {
      throw new BadRequestException('startDate and endDate are required (YYYY-MM-DD)');
    }
    if (startDate > endDate) {
      throw new BadRequestException('startDate must be before or equal to endDate');
    }
    return { startDate, endDate };
  }

  @Get('attendance')
  async attendance(
    @UserTenantId() tenantId: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('guardId') guardId?: string,
    @Query('format') format?: string,
    @Res({ passthrough: true }) res?: Response,
  ) {
    const range = this.validateRange(startDate, endDate);
    const data = await this.service.attendanceReport(tenantId, range.startDate, range.endDate, guardId);
    if (format === 'csv' && res) {
      const csv = this.service.toCsv(data as Record<string, unknown>[]);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=attendance.csv');
      return csv;
    }
    return data;
  }

  @Get('timesheets')
  async timesheets(
    @UserTenantId() tenantId: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('format') format?: string,
    @Res({ passthrough: true }) res?: Response,
  ) {
    const range = this.validateRange(startDate, endDate);
    const data = await this.service.timesheets(tenantId, range.startDate, range.endDate);
    if (format === 'csv' && res) {
      const csv = this.service.toCsv(data as Record<string, unknown>[]);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=timesheets.csv');
      return csv;
    }
    return data;
  }
}
