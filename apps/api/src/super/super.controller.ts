import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { SuperService } from './super.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import {
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Matches,
  MinLength,
} from 'class-validator';

class CreateCompanyDto {
  @IsString() @MinLength(2) name: string;
  @IsString() @Matches(/^[a-z0-9-]+$/) slug: string;
  @IsOptional() @IsEnum(['FREE', 'BASIC', 'PRO']) plan?: string;
  @IsDateString() expiresAt: string;
}

class UpdateCompanyDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() slug?: string;
  @IsOptional() @IsEnum(['FREE', 'BASIC', 'PRO']) plan?: string;
  @IsOptional() @IsEnum(['ACTIVE', 'SUSPENDED']) status?: string;
  @IsOptional() @IsDateString() expiresAt?: string;
}

class CreatePaymentDto {
  @IsUUID() tenantCompanyId: string;
  @IsNumber() @IsPositive() amount: number;
  @IsOptional() @IsEnum(['PAID', 'PENDING', 'FAILED']) status?: string;
  @IsString() @Matches(/^\d{4}-\d{2}$/) billingPeriod: string;
}

@Controller('super')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.SUPER_ADMIN)
export class SuperController {
  constructor(private service: SuperService) {}

  @Get('dashboard')
  dashboard() {
    return this.service.getOwnerDashboard();
  }

  @Get('companies')
  listCompanies() {
    return this.service.getAllCompanies();
  }

  @Post('companies')
  createCompany(@Body() dto: CreateCompanyDto) {
    return this.service.createCompany(dto);
  }

  @Patch('companies/:id')
  updateCompany(@Param('id') id: string, @Body() dto: UpdateCompanyDto) {
    return this.service.updateCompany(id, dto);
  }

  @Get('payments')
  listPayments() {
    return this.service.getAllPayments();
  }

  @Post('payments')
  createPayment(@Body() dto: CreatePaymentDto) {
    return this.service.createPayment(dto);
  }
}
