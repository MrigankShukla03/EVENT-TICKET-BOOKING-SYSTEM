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
      venue: 'Royal Opera House, Mumbai',
      category: 'Concert',
      dateTime: new Date(now + 14 * dayMs),
      ticketPrice: '1499.00',
      seatsAvailable: 120,
    },
    {
      eventCode: 'EVT-1043',
      name: 'Cloud & AI Craftsmanship Summit',
      venue: 'BIEC Convention Hall, Bengaluru',
      category: 'Conference',
      dateTime: new Date(now + 21 * dayMs),
      ticketPrice: '3499.00',
      seatsAvailable: 250,
    },
    {
      eventCode: 'EVT-1044',
      name: 'Blue Note Quartet Acoustic Evening',
      venue: 'NCPA Tata Theatre, Mumbai',
      category: 'Concert',
      dateTime: new Date(now + 10 * dayMs),
      ticketPrice: '1999.00',
      seatsAvailable: 12, // Limited availability demo state
    },
    {
      eventCode: 'EVT-1045',
      name: 'Design Systems Architecture Workshop',
      venue: 'T-Hub Innovation Arena, Hyderabad',
      category: 'Workshop',
      dateTime: new Date(now + 30 * dayMs),
      ticketPrice: '2499.00',
      seatsAvailable: 40,
    },
    {
      eventCode: 'EVT-1046',
      name: 'Championship Arena Finals',
      venue: 'Narendra Modi Stadium Pavilion, Ahmedabad',
      category: 'Sports',
      dateTime: new Date(now + 18 * dayMs),
      ticketPrice: '2999.00',
      seatsAvailable: 85,
    },
    {
      eventCode: 'EVT-1047',
      name: 'The Glass Menagerie Revival',
      venue: 'Prithvi Theatre, Mumbai',
      category: 'Theatre',
      dateTime: new Date(now + 25 * dayMs),
      ticketPrice: '1250.00',
      seatsAvailable: 60,
    },
    {
      eventCode: 'EVT-1048',
      name: 'Friday Late Night Standup Showcase',
      venue: 'The Habitat Comedy Club, Pune',
      category: 'Comedy',
      dateTime: new Date(now + 7 * dayMs),
      ticketPrice: '799.00',
      seatsAvailable: 0, // Sold-out upcoming demo state
    },
    {
      eventCode: 'EVT-1049',
      name: 'Clean Code & TDD Bootcamp (Archived)',
      venue: 'StagePass Learning Center, Pune',
      category: 'Workshop',
      dateTime: new Date(now - 3 * dayMs), // Past event demo state (visible in Admin Manage Events)
      ticketPrice: '1500.00',
      seatsAvailable: 15,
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
