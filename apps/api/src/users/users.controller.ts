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



@Controller('users')

@UseGuards(JwtAuthGuard, RolesGuard)

@Roles(UserRole.ADMIN)

export class UsersController {

  constructor(private service: UsersService) {}



  @Get()

  findAll() {

    return this.service.findAll();

  }



  @Post()

  create(@Body() dto: CreateUserDto) {

    return this.service.create(dto);

  }



  @Patch(':id')

  update(@Param('id') id: string, @Body() dto: UpdateUserDto) {

    return this.service.update(id, dto);

  }



  @Delete(':id')

  remove(@Param('id') id: string, @Request() req: { user: { userId: string } }) {

    if (req.user.userId === id) {

      throw new BadRequestException('Cannot delete your own account');

    }

    return this.service.remove(id);

  }

}

