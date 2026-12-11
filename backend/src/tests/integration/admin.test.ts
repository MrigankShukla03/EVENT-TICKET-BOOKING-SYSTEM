import { BookingStatus, Role } from '@prisma/client';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app';
import { prisma } from '../../config/prisma';
import { createAuthenticatedUser, resetDatabase } from '../helpers/testDb';

function futureDate(daysFromNow: number): Date {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
}

describe('Admin Dashboard API (GET /api/admin/dashboard)', () => {
  const app = createApp();

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('returns live aggregate metrics, low-capacity alerts, and recent bookings for ADMIN', async () => {
    const admin = await createAuthenticatedUser({ role: Role.ADMIN });
    const customer = await createAuthenticatedUser({ role: Role.USER, name: 'Riya Verma' });

    const lowCapEvent = await prisma.event.create({
      data: {
        eventCode: 'EVT-LOW-1',
        name: 'Intimate Jazz Session',
        venue: 'Jazz Loft',
        category: 'Concert',
        dateTime: futureDate(5),
        ticketPrice: '50.00',
        seatsAvailable: 8,
      },
    });

    const normalEvent = await prisma.event.create({
      data: {
        eventCode: 'EVT-NORM-1',
        name: 'Large Tech Conference',
        venue: 'Expo Center',
        category: 'Conference',
        dateTime: futureDate(12),
        ticketPrice: '120.50',
        seatsAvailable: 150,
      },
    });

    await prisma.booking.createMany({
      data: [
        {
          userId: customer.user.id,
          eventId: lowCapEvent.id,
          tickets: 2,
          ticketPriceAtBooking: '50.00',
          totalPrice: '100.00',
          status: BookingStatus.CONFIRMED,
        },
        {
          userId: customer.user.id,
          eventId: normalEvent.id,
          tickets: 1,
          ticketPriceAtBooking: '120.50',
          totalPrice: '120.50',
          status: BookingStatus.CANCELLED,
        },
      ],
    });

    const response = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${admin.token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.stats).toEqual({
      totalUpcomingEvents: 2,
      totalSeatsAvailable: 158,
      totalConfirmedBookings: 1,
      totalTicketsSold: 2,
      grossConfirmedRevenue: '100.00',
    });
    expect(response.body.data.lowCapacityEvents).toHaveLength(1);
    expect(response.body.data.lowCapacityEvents[0].eventCode).toBe('EVT-LOW-1');
    expect(response.body.data.recentBookings).toHaveLength(2);
  });

  it('rejects regular USER with 403 Forbidden', async () => {
    const user = await createAuthenticatedUser({ role: Role.USER });

    const response = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${user.token}`);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  it('rejects unauthenticated requests with 401 Unauthorized', async () => {
    const response = await request(app).get('/api/admin/dashboard');
    expect(response.status).toBe(401);
  });
});
