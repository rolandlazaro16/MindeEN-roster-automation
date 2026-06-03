import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SuperService {
  constructor(private prisma: PrismaService) {}

  // ─── Companies ────────────────────────────────────────────────────────────

  async getAllCompanies() {
    const companies = await this.prisma.tenantCompany.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { users: true, guards: true, sites: true } },
        payments: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
    });
    return companies;
  }

  async createCompany(data: {
    name: string;
    slug: string;
    plan?: string;
    expiresAt: string;
  }) {
    return this.prisma.tenantCompany.create({
      data: {
        name: data.name,
        slug: data.slug,
        plan: data.plan ?? 'BASIC',
        status: 'ACTIVE',
        expiresAt: new Date(data.expiresAt),
      },
    });
  }

  async updateCompany(
    id: string,
    data: Partial<{
      name: string;
      slug: string;
      plan: string;
      status: string;
      expiresAt: string;
    }>,
  ) {
    return this.prisma.tenantCompany.update({
      where: { id },
      data: {
        ...data,
        expiresAt: data.expiresAt ? new Date(data.expiresAt) : undefined,
      },
    });
  }

  // ─── Payments ─────────────────────────────────────────────────────────────

  async getAllPayments() {
    return this.prisma.payment.findMany({
      orderBy: { createdAt: 'desc' },
      include: { tenantCompany: { select: { name: true, slug: true } } },
    });
  }

  async createPayment(data: {
    tenantCompanyId: string;
    amount: number;
    status?: string;
    billingPeriod: string;
  }) {
    const payment = await this.prisma.payment.create({
      data: {
        tenantCompanyId: data.tenantCompanyId,
        amount: data.amount,
        status: data.status ?? 'PAID',
        billingPeriod: data.billingPeriod,
      },
      include: { tenantCompany: { select: { name: true } } },
    });

    // Auto-extend expiry by 30 days when payment is PAID
    if (data.status === 'PAID' || !data.status) {
      const company = await this.prisma.tenantCompany.findUnique({
        where: { id: data.tenantCompanyId },
      });
      if (company) {
        const base = company.expiresAt > new Date() ? company.expiresAt : new Date();
        const newExpiry = new Date(base);
        newExpiry.setDate(newExpiry.getDate() + 30);
        await this.prisma.tenantCompany.update({
          where: { id: data.tenantCompanyId },
          data: { expiresAt: newExpiry },
        });
      }
    }

    return payment;
  }

  // ─── Dashboard / Metrics ──────────────────────────────────────────────────

  async getOwnerDashboard() {
    const now = new Date();
    const thirtyDaysOut = new Date();
    thirtyDaysOut.setDate(now.getDate() + 30);

    const [
      totalCompanies,
      activeCompanies,
      suspendedCompanies,
      expiringCompanies,
      payments,
      recentPayments,
    ] = await Promise.all([
      this.prisma.tenantCompany.count(),
      this.prisma.tenantCompany.count({ where: { status: 'ACTIVE' } }),
      this.prisma.tenantCompany.count({ where: { status: 'SUSPENDED' } }),
      this.prisma.tenantCompany.count({
        where: { status: 'ACTIVE', expiresAt: { lte: thirtyDaysOut, gte: now } },
      }),
      this.prisma.payment.findMany({
        where: { status: 'PAID' },
        select: { amount: true, createdAt: true, billingPeriod: true },
      }),
      this.prisma.payment.findMany({
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: { tenantCompany: { select: { name: true } } },
      }),
    ]);

    const totalRevenue = payments.reduce((sum, p) => sum + p.amount, 0);

    // Monthly revenue for chart (last 6 months)
    const monthlyRevenue = this.buildMonthlyRevenue(payments, 6);

    return {
      totalCompanies,
      activeCompanies,
      suspendedCompanies,
      expiringCompanies,
      totalRevenue,
      monthlyRevenue,
      recentPayments,
    };
  }

  private buildMonthlyRevenue(
    payments: { amount: number; createdAt: Date; billingPeriod: string }[],
    months: number,
  ) {
    const result: { month: string; revenue: number }[] = [];
    for (let i = months - 1; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const revenue = payments
        .filter((p) => p.billingPeriod === key)
        .reduce((sum, p) => sum + p.amount, 0);
      result.push({ month: key, revenue });
    }
    return result;
  }
}
