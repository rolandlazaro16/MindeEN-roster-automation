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

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: { passwordHash, name: adminName },
    create: {
      email: adminEmail,
      passwordHash,
      name: adminName,
      role: UserRole.ADMIN,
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
      },
      create: {
        email: opsEmail,
        passwordHash: await bcrypt.hash(opsPassword, 10),
        name: process.env.SEED_OPS_NAME || 'Operations Manager',
        role: UserRole.OPERATIONS,
      },
    });
  }

  if (process.env.SEED_SAMPLE_DATA !== 'true') {
    console.log('Seed complete (admin only):', admin.email);
    return;
  }

  let dayShift = await prisma.shift.findFirst({ where: { name: 'Day' } });
  if (!dayShift) {
    dayShift = await prisma.shift.create({
      data: { name: 'Day', startTime: '06:00', endTime: '18:00' },
    });
  }

  let nightShift = await prisma.shift.findFirst({ where: { name: 'Night' } });
  if (!nightShift) {
    nightShift = await prisma.shift.create({
      data: { name: 'Night', startTime: '18:00', endTime: '06:00' },
    });
  }

  const siteCount = await prisma.site.count();
  if (siteCount === 0) {
    console.log('No sample sites seeded — add sites via the dashboard.');
  }

  const guardCount = await prisma.guard.count();
  if (guardCount === 0) {
    console.log('No sample guards seeded — add guards via the dashboard.');
  }

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  console.log('Seed complete:', {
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
