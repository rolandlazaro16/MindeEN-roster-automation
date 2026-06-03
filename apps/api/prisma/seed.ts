import { PrismaClient, UserRole, GuardStatus, StandbyStatus, AssignmentStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  if (process.env.SEED_DATABASE !== 'true') {
    console.log('Seed skipped. Set SEED_DATABASE=true to run.');
    return;
  }

  const adminEmail = process.env.SEED_ADMIN_EMAIL;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword) {
    throw new Error('SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD are required when SEED_DATABASE=true');
  }

  const adminName = process.env.SEED_ADMIN_NAME || 'System Administrator';
  const passwordHash = await bcrypt.hash(adminPassword, 10);

  const company = await prisma.tenantCompany.upsert({
    where: { slug: 'minden' },
    update: {},
    create: {
      name: 'Minden Security',
      slug: 'minden',
      status: 'ACTIVE',
      plan: 'PRO',
      expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
    },
  });

  const superEmail = 'super@minden.com';
  const superPasswordHash = await bcrypt.hash('SuperAdminPassword123!', 10);
  await prisma.user.upsert({
    where: { email: superEmail },
    update: { passwordHash: superPasswordHash, name: 'Minden Owner' },
    create: {
      email: superEmail,
      passwordHash: superPasswordHash,
      name: 'Minden Owner',
      role: UserRole.SUPER_ADMIN,
    },
  });

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: { passwordHash, name: adminName, tenantCompanyId: company.id },
    create: {
      email: adminEmail,
      passwordHash,
      name: adminName,
      role: UserRole.ADMIN,
      tenantCompanyId: company.id,
    },
  });

  const opsEmail = process.env.SEED_OPS_EMAIL;
  const opsPassword = process.env.SEED_OPS_PASSWORD;
  if (opsEmail && opsPassword) {
    await prisma.user.upsert({
      where: { email: opsEmail },
      update: {
        passwordHash: await bcrypt.hash(opsPassword, 10),
        name: process.env.SEED_OPS_NAME || 'Operations Manager',
        tenantCompanyId: company.id,
      },
      create: {
        email: opsEmail,
        passwordHash: await bcrypt.hash(opsPassword, 10),
        name: process.env.SEED_OPS_NAME || 'Operations Manager',
        role: UserRole.OPERATIONS,
        tenantCompanyId: company.id,
      },
    });
  }

  if (process.env.SEED_SAMPLE_DATA !== 'true') {
    console.log('Seed complete (admin only):', admin.email);
    return;
  }

  let dayShift = await prisma.shift.findFirst({ where: { name: 'Day', tenantCompanyId: company.id } });
  if (!dayShift) {
    dayShift = await prisma.shift.create({
      data: { name: 'Day', startTime: '06:00', endTime: '18:00', tenantCompanyId: company.id },
    });
  }

  let nightShift = await prisma.shift.findFirst({ where: { name: 'Night', tenantCompanyId: company.id } });
  if (!nightShift) {
    nightShift = await prisma.shift.create({
      data: { name: 'Night', startTime: '18:00', endTime: '06:00', tenantCompanyId: company.id },
    });
  }

  const siteCount = await prisma.site.count({ where: { tenantCompanyId: company.id } });
  if (siteCount === 0) {
    console.log('No sample sites seeded — add sites via the dashboard.');
  }

  const guardCount = await prisma.guard.count({ where: { tenantCompanyId: company.id } });
  if (guardCount === 0) {
    console.log('No sample guards seeded — add guards via the dashboard.');
  }

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  console.log('Seed complete:', {
    superAdmin: superEmail,
    admin: admin.email,
    shifts: [dayShift.name, nightShift.name],
    sampleData: true,
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
