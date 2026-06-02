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

@Controller('sites')
@UseGuards(JwtAuthGuard)
export class SitesController {
  constructor(private service: SitesService) {}

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateSiteDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: Partial<CreateSiteDto>) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
