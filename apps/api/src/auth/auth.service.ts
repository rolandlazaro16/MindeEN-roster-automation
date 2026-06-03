import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
  ) {}

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: { tenantCompany: true },
    });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid credentials');
    }
    if (user.role !== 'SUPER_ADMIN' && user.tenantCompanyId) {
      if (user.tenantCompany?.status === 'SUSPENDED') {
        throw new UnauthorizedException('Akaunti ya kampuni imezuiwa. Wasiliana na msimamizi.');
      }
      if (user.tenantCompany && new Date() > new Date(user.tenantCompany.expiresAt)) {
        throw new UnauthorizedException('Muda wa matumizi ya mfumo kwa kampuni hii umekwisha.');
      }
    }
    const payload = { sub: user.id, email: user.email, role: user.role };
    return {
      accessToken: this.jwt.sign(payload),
      user: { id: user.id, email: user.email, name: user.name, role: user.role, tenantCompanyId: user.tenantCompanyId },
    };
  }

  async validateUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { tenantCompany: true },
    });
    if (!user) return null;
    if (user.role !== 'SUPER_ADMIN' && user.tenantCompanyId) {
      if (user.tenantCompany?.status === 'SUSPENDED') {
        throw new UnauthorizedException('Akaunti ya kampuni imezuiwa.');
      }
      if (user.tenantCompany && new Date() > new Date(user.tenantCompany.expiresAt)) {
        throw new UnauthorizedException('Muda wa matumizi ya mfumo umekwisha.');
      }
    }
    return { id: user.id, email: user.email, name: user.name, role: user.role, tenantCompanyId: user.tenantCompanyId };
  }
}
