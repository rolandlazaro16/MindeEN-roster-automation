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

@Controller('roster/assignments')
@UseGuards(JwtAuthGuard)
export class RosterController {
  constructor(private service: RosterService) {}

  @Get()
  findAll(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('siteId') siteId?: string,
    @Query('guardId') guardId?: string,
  ) {
    return this.service.findAll({ startDate, endDate, siteId, guardId });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post()
  create(@Body() dto: AssignmentDto) {
    return this.service.create(dto);
  }

  @Post('bulk')
  bulk(@Body() dto: BulkDto) {
    return this.service.bulkCreate(dto.items);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body()
    dto: Partial<AssignmentDto & { status: AssignmentStatus }>,
  ) {
    return this.service.update(id, dto);
  }

  @Post(':id/replace')
  replace(@Param('id') id: string, @Body() dto: ReplaceDto) {
    return this.service.replaceWithStandby(id, dto.standbyGuardId);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
