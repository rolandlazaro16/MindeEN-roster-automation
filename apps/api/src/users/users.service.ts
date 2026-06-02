import {

  BadRequestException,

  ConflictException,

  Injectable,

  NotFoundException,

} from '@nestjs/common';

import { UserRole } from '@prisma/client';

import * as bcrypt from 'bcrypt';

import { PrismaService } from '../prisma/prisma.service';



@Injectable()

export class UsersService {

  constructor(private prisma: PrismaService) {}



  findAll() {

    return this.prisma.user.findMany({

      select: { id: true, email: true, name: true, role: true, createdAt: true },

      orderBy: { createdAt: 'desc' },

    });

  }



  async create(data: { email: string; password: string; name: string; role: UserRole }) {

    const existing = await this.prisma.user.findUnique({ where: { email: data.email } });

    if (existing) throw new ConflictException('Email already registered');

    const passwordHash = await bcrypt.hash(data.password, 10);

    return this.prisma.user.create({

      data: {

        email: data.email,

        passwordHash,

        name: data.name,

        role: data.role,

      },

      select: { id: true, email: true, name: true, role: true, createdAt: true },

    });

  }



  async update(

    id: string,

    data: { name?: string; email?: string; role?: UserRole; password?: string },

  ) {

    const user = await this.prisma.user.findUnique({ where: { id } });

    if (!user) throw new NotFoundException('User not found');



    if (data.email && data.email !== user.email) {

      const existing = await this.prisma.user.findUnique({ where: { email: data.email } });

      if (existing) throw new ConflictException('Email already registered');

    }



    const patch: {

      name?: string;

      email?: string;

      role?: UserRole;

      passwordHash?: string;

    } = {};

    if (data.name !== undefined) patch.name = data.name;

    if (data.email !== undefined) patch.email = data.email;

    if (data.role !== undefined) patch.role = data.role;

    if (data.password) patch.passwordHash = await bcrypt.hash(data.password, 10);



    if (Object.keys(patch).length === 0) {

      throw new BadRequestException('No fields to update');

    }



    return this.prisma.user.update({

      where: { id },

      data: patch,

      select: { id: true, email: true, name: true, role: true, createdAt: true },

    });

  }



  async remove(id: string) {

    const user = await this.prisma.user.findUnique({ where: { id } });

    if (!user) throw new NotFoundException('User not found');

    return this.prisma.user.delete({

      where: { id },

      select: { id: true, email: true },

    });

  }

}

