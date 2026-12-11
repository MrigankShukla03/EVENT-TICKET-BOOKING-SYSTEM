import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app';
import { env } from '../../config/env';
import { prisma } from '../../config/prisma';
import { createAuthenticatedUser, resetDatabase } from '../helpers/testDb';

describe('Authentication & JWT API', () => {
  const app = createApp();

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user, hashes password in DB, and returns JWT without passwordHash', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Aarav Sharma',
        email: 'Aarav@Example.com',
        password: 'StrongPassword1',
      });

      expect(response.status).toBe(201);
      expect(response.body.data.token).toBeTypeOf('string');
      expect(response.body.data.user).toMatchObject({
        name: 'Aarav Sharma',
        email: 'aarav@example.com',
        role: 'USER',
      });
      expect(response.body.data.user.passwordHash).toBeUndefined();

      const storedUser = await prisma.user.findUnique({
        where: { email: 'aarav@example.com' },
      });
      expect(storedUser).not.toBeNull();
      expect(storedUser?.passwordHash).not.toBe('StrongPassword1');
      expect(storedUser?.passwordHash.startsWith('$2')).toBe(true);
    });

    it('ignores any role supplied by client and always assigns USER', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Privilege Escalation Attempt',
        email: 'sneaky@example.com',
        password: 'StrongPassword1',
        role: 'ADMIN',
      });

      expect(response.status).toBe(201);
      expect(response.body.data.user.role).toBe('USER');

      const storedUser = await prisma.user.findUnique({
        where: { email: 'sneaky@example.com' },
      });
      expect(storedUser?.role).toBe('USER');
    });

    it('rejects duplicate email registration (case-insensitive) with 409', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'First User',
        email: 'duplicate@example.com',
        password: 'StrongPassword1',
      });

      const response = await request(app).post('/api/auth/register').send({
        name: 'Second User',
        email: 'DUPLICATE@example.com',
        password: 'AnotherPassword1',
      });

      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('EMAIL_ALREADY_EXISTS');
    });

    it('rejects invalid registration input with 400 validation errors', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: '',
        email: 'not-an-email',
        password: 'short',
      });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(Array.isArray(response.body.error.details)).toBe(true);
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in an existing user and returns user details and a valid JWT', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Priya Patel',
        email: 'priya@example.com',
        password: 'ValidPassword1',
      });

      const response = await request(app).post('/api/auth/login').send({
        email: 'PRIYA@example.com',
        password: 'ValidPassword1',
      });

      expect(response.status).toBe(200);
      expect(response.body.data.token).toBeTypeOf('string');
      expect(response.body.data.user).toMatchObject({
        name: 'Priya Patel',
        email: 'priya@example.com',
        role: 'USER',
      });
      expect(response.body.data.user.passwordHash).toBeUndefined();
    });

    it('rejects login with incorrect password with 401', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Priya Patel',
        email: 'priya@example.com',
        password: 'ValidPassword1',
      });

      const response = await request(app).post('/api/auth/login').send({
        email: 'priya@example.com',
        password: 'WrongPassword1',
      });

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('INVALID_CREDENTIALS');
    });

    it('rejects login for unregistered email with 401', async () => {
      const response = await request(app).post('/api/auth/login').send({
        email: 'ghost@example.com',
        password: 'ValidPassword1',
      });

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('INVALID_CREDENTIALS');
    });
  });

  describe('GET /api/auth/me (JWT verification)', () => {
    it('returns the authenticated user profile when a valid JWT is provided', async () => {
      const { user, token } = await createAuthenticatedUser({
        name: 'Meera Nair',
        email: 'meera@example.com',
      });

      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data.user).toMatchObject({
        id: user.id,
        name: 'Meera Nair',
        email: 'meera@example.com',
        role: 'USER',
      });
      expect(response.body.data.user.passwordHash).toBeUndefined();
    });

    it('rejects missing Authorization header with 401', async () => {
      const response = await request(app).get('/api/auth/me');

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('UNAUTHORIZED');
    });

    it('rejects invalid JWT signature with 401', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token');

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('INVALID_TOKEN');
    });

    it('rejects expired JWT with 401', async () => {
      const { user } = await createAuthenticatedUser();
      const expiredToken = jwt.sign(
        { sub: user.id, email: user.email, role: user.role },
        env.JWT_SECRET,
        { expiresIn: -10 },
      );

      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${expiredToken}`);

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('TOKEN_EXPIRED');
    });
  });
});
