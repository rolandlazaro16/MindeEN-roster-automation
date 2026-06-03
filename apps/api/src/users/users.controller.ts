import {

  BadRequestException,

  Body,

  Controller,

  Delete,

  Get,

  Param,

  Patch,

  Post,

  Request,

  UseGuards,

} from '@nestjs/common';

import { UserRole } from '@prisma/client';

import { UsersService } from './users.service';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';

import { RolesGuard } from '../auth/roles.guard';

import { Roles } from '../auth/roles.decorator';

import { IsEmail, IsEnum, IsOptional, IsString, MinLength } from 'class-validator';



class CreateUserDto {

  @IsEmail()

  email: string;



  @IsString()

  @MinLength(8)

  password: string;



  @IsString()

  @MinLength(2)

  name: string;



  @IsEnum(UserRole)

  role: UserRole;

}



class UpdateUserDto {

  @IsOptional()

  @IsString()

  @MinLength(2)

  name?: string;



  @IsOptional()

  @IsEmail()

  email?: string;



  @IsOptional()

  @IsEnum(UserRole)

  role?: UserRole;



  @IsOptional()

  @IsString()

  @MinLength(8)

  password?: string;

}



import { UserTenantId } from '../auth/tenant.decorator';

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class UsersController {
  constructor(private service: UsersService) {}

  @Get()
  findAll(@UserTenantId() tenantId: string) {
    return this.service.findAll(tenantId);
  }

  @Post()
  create(@UserTenantId() tenantId: string, @Body() dto: CreateUserDto) {
    return this.service.create(tenantId, dto);
  }

  @Patch(':id')
  update(
    @UserTenantId() tenantId: string,
    @Param('id') id: string,
    @Body() dto: UpdateUserDto,
  ) {
    return this.service.update(tenantId, id, dto);
  }

  @Delete(':id')
  remove(
    @UserTenantId() tenantId: string,
    @Param('id') id: string,
    @Request() req: { user: { userId: string } },
  ) {
    if (req.user.userId === id) {
      throw new BadRequestException('Cannot delete your own account');
    }
    return this.service.remove(tenantId, id);
  }
}

