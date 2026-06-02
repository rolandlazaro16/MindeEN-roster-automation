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

@Controller('guards')
@UseGuards(JwtAuthGuard)
export class GuardsController {
  constructor(private service: GuardsService) {}

  @Get()
  findAll(@Query('status') status?: GuardStatus, @Query('rank') rank?: string) {
    return this.service.findAll({ status, rank });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateGuardDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: Partial<CreateGuardDto>) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
