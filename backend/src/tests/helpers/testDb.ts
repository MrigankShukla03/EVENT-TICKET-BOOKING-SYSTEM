import { Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../../config/prisma';
import { env } from '../../config/env';

export async function resetDatabase(): Promise<void> {
  if (!env.DATABASE_URL.includes('stagepass_test')) {
    throw new Error(
      `Refusing to TRUNCATE non-test database! Current DATABASE_URL does not target stagepass_test.`,
    );
  }
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "bookings", "events", "users" RESTART IDENTITY CASCADE',
  );
}

export interface SeededUserResult {
  user: {
    id: string;
    name: string;
    email: string;
    role: Role;
  };
  token: string;
}

export async function createAuthenticatedUser(overrides?: {
  name?: string;
  email?: string;
  password?: string;
  role?: Role;
}): Promise<SeededUserResult> {
  const email = (overrides?.email ?? `user-${Date.now()}-${Math.random()}@stagepass.test`)
    .trim()
    .toLowerCase();
  const name = overrides?.name ?? 'Test User';
  const password = overrides?.password ?? 'Password123!';
  const role = overrides?.role ?? Role.USER;

  const passwordHash = await bcrypt.hash(password, env.BCRYPT_SALT_ROUNDS);

  const created = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role,
    },
  });

  const token = jwt.sign(
    { sub: created.id, email: created.email, role: created.role },
    env.JWT_SECRET,
    { expiresIn: '1h' },
  );

  return {
    user: {
      id: created.id,
      name: created.name,
      email: created.email,
      role: created.role,
    },
    token,
  };
}
