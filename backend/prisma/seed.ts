import dotenv from 'dotenv';
import path from 'path';
import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const prisma = new PrismaClient();

async function seed(): Promise<void> {
  const adminName = process.env.SEED_ADMIN_NAME?.trim();
  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;

  if (!adminName || !adminEmail || !adminPassword) {
    throw new Error(
      'Missing SEED_ADMIN_NAME, SEED_ADMIN_EMAIL, or SEED_ADMIN_PASSWORD in backend/.env. Refusing to seed hardcoded credentials.',
    );
  }

  const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS ?? 10);
  const passwordHash = await bcrypt.hash(adminPassword, saltRounds);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: adminName,
      role: Role.ADMIN,
    },
    create: {
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: Role.ADMIN,
    },
  });

  console.info(`Seeded admin account: ${admin.email} (${admin.role})`);

  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  const sampleEvents = [
    {
      eventCode: 'EVT-1042',
      name: 'Midnight Synthwave Live',
      venue: 'The Fillmore Auditorium, San Francisco',
      category: 'Concert',
      dateTime: new Date(now + 14 * dayMs),
      ticketPrice: '49.00',
      seatsAvailable: 120,
    },
    {
      eventCode: 'EVT-1043',
      name: 'Cloud & AI Craftsmanship Summit',
      venue: 'Moscone West Convention Center, San Francisco',
      category: 'Conference',
      dateTime: new Date(now + 21 * dayMs),
      ticketPrice: '149.00',
      seatsAvailable: 250,
    },
    {
      eventCode: 'EVT-1044',
      name: 'Blue Note Quartet Acoustic Evening',
      venue: 'SFJAZZ Center, San Francisco',
      category: 'Concert',
      dateTime: new Date(now + 10 * dayMs),
      ticketPrice: '65.00',
      seatsAvailable: 14,
    },
    {
      eventCode: 'EVT-1045',
      name: 'Design Systems Architecture Workshop',
      venue: 'Innovation Hub Loft, Seattle',
      category: 'Workshop',
      dateTime: new Date(now + 30 * dayMs),
      ticketPrice: '85.00',
      seatsAvailable: 40,
    },
    {
      eventCode: 'EVT-1046',
      name: 'Championship Arena Finals',
      venue: 'Chase Center, San Francisco',
      category: 'Sports',
      dateTime: new Date(now + 18 * dayMs),
      ticketPrice: '120.00',
      seatsAvailable: 85,
    },
    {
      eventCode: 'EVT-1047',
      name: 'The Glass Menagerie Revival',
      venue: 'Orpheum Theatre, New York',
      category: 'Theatre',
      dateTime: new Date(now + 25 * dayMs),
      ticketPrice: '75.50',
      seatsAvailable: 60,
    },
  ];

  for (const evt of sampleEvents) {
    const existing = await prisma.event.findFirst({
      where: { eventCode: evt.eventCode, deletedAt: null },
    });

    if (!existing) {
      await prisma.event.create({ data: evt });
      console.info(`Seeded event: ${evt.eventCode} — ${evt.name}`);
    } else {
      console.info(`Skipped existing event: ${evt.eventCode}`);
    }
  }
}

seed()
  .catch((error: unknown) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
