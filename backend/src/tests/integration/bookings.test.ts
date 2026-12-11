import { BookingStatus, Role } from '@prisma/client';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app';
import { prisma } from '../../config/prisma';
import { createAuthenticatedUser, resetDatabase } from '../helpers/testDb';

function futureDate(daysFromNow: number): Date {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
}

function pastDate(hoursAgo: number): Date {
  return new Date(Date.now() - hoursAgo * 60 * 60 * 1000);
}

describe('Bookings, Cancellation & Concurrency API (Rules 2-11)', () => {
  const app = createApp();

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('POST /api/events/:id/book', () => {
    it('creates a confirmed booking with exact decimal totalPrice and deducts seats (Rules 5 & 6)', async () => {
      const customer = await createAuthenticatedUser({ role: Role.USER });
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-BK-1',
          name: 'Acoustic Night',
          venue: 'Blue Note Hall',
          category: 'Concert',
          dateTime: futureDate(10),
          ticketPrice: '19.99',
          seatsAvailable: 15,
        },
      });

      const response = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${customer.token}`)
        .send({ tickets: 3 });

      expect(response.status).toBe(201);
      expect(response.body.data.booking).toMatchObject({
        userId: customer.user.id,
        eventId: event.id,
        tickets: 3,
        ticketPriceAtBooking: '19.99',
        totalPrice: '59.97',
        status: BookingStatus.CONFIRMED,
      });
      expect(response.body.data.booking.bookingDateTime).toBeTypeOf('string');

      const refreshedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(refreshedEvent?.seatsAvailable).toBe(12);
    });

    it('preserves historical ticketPriceAtBooking and totalPrice if event price changes later (Rule 6)', async () => {
      const admin = await createAuthenticatedUser({ role: Role.ADMIN });
      const customer = await createAuthenticatedUser({ role: Role.USER });
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-PRICE-LOCK',
          name: 'Dynamic Pricing Show',
          venue: 'Main Arena',
          category: 'Concert',
          dateTime: futureDate(14),
          ticketPrice: '49.99',
          seatsAvailable: 50,
        },
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${customer.token}`)
        .send({ tickets: 2 });
      expect(bookRes.status).toBe(201);
      const bookingId = bookRes.body.data.booking.id as string;

      // Admin later raises the event ticket price
      const updateRes = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ ticketPrice: 99.99 });
      expect(updateRes.status).toBe(200);

      // Historical booking must remain locked at original price
      const detailRes = await request(app)
        .get(`/api/bookings/${bookingId}`)
        .set('Authorization', `Bearer ${customer.token}`);
      expect(detailRes.status).toBe(200);
      expect(detailRes.body.data.booking.ticketPriceAtBooking).toBe('49.99');
      expect(detailRes.body.data.booking.totalPrice).toBe('99.98');
    });

    it('enforces Rule 2: rejects 0, negative, decimal, missing, and non-numeric ticket counts without mutating seats', async () => {
      const customer = await createAuthenticatedUser({ role: Role.USER });
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-RULE-2',
          name: 'Validation Show',
          venue: 'Hall A',
          category: 'Theatre',
          dateTime: futureDate(8),
          ticketPrice: '30.00',
          seatsAvailable: 25,
        },
      });

      const invalidPayloads = [
        { tickets: 0 },
        { tickets: -3 },
        { tickets: 1.5 },
        { tickets: '2' },
        { tickets: null },
        {},
      ];

      for (const payload of invalidPayloads) {
        const res = await request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${customer.token}`)
          .send(payload);
        expect(res.status).toBe(400);
      }

      const unchanged = await prisma.event.findUnique({ where: { id: event.id } });
      expect(unchanged?.seatsAvailable).toBe(25);
    });

    it('enforces Rule 3: rejects booking exceeding seatsAvailable without changing seats', async () => {
      const customer = await createAuthenticatedUser({ role: Role.USER });
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-RULE-3',
          name: 'Almost Sold Out',
          venue: 'Club Room',
          category: 'Concert',
          dateTime: futureDate(6),
          ticketPrice: '40.00',
          seatsAvailable: 3,
        },
      });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${customer.token}`)
        .send({ tickets: 4 });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('INSUFFICIENT_SEATS');

      const unchanged = await prisma.event.findUnique({ where: { id: event.id } });
      expect(unchanged?.seatsAvailable).toBe(3);
    });

    it('enforces Rule 4: rejects booking an event that has already started without changing seats', async () => {
      const customer = await createAuthenticatedUser({ role: Role.USER });
      const pastEvent = await prisma.event.create({
        data: {
          eventCode: 'EVT-PAST-BK',
          name: 'Already Started Show',
          venue: 'Old Theatre',
          category: 'Theatre',
          dateTime: pastDate(2),
          ticketPrice: '35.00',
          seatsAvailable: 20,
        },
      });

      const res = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${customer.token}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('EVENT_ALREADY_STARTED');

      const unchanged = await prisma.event.findUnique({ where: { id: pastEvent.id } });
      expect(unchanged?.seatsAvailable).toBe(20);
    });
  });

  describe('GET /api/bookings/me & GET /api/bookings/:id', () => {
    it('returns only the logged-in user bookings and enforces owner-or-admin access on GET /api/bookings/:id', async () => {
      const userA = await createAuthenticatedUser({ role: Role.USER });
      const userB = await createAuthenticatedUser({ role: Role.USER });
      const admin = await createAuthenticatedUser({ role: Role.ADMIN });

      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-HIST',
          name: 'History Event',
          venue: 'Civic Center',
          category: 'Conference',
          dateTime: futureDate(10),
          ticketPrice: '60.00',
          seatsAvailable: 40,
        },
      });

      const bookA = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ tickets: 2 });
      const bookingAId = bookA.body.data.booking.id as string;

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userB.token}`)
        .send({ tickets: 1 });

      const myBookingsA = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userA.token}`);
      expect(myBookingsA.status).toBe(200);
      expect(myBookingsA.body.data.bookings).toHaveLength(1);
      expect(myBookingsA.body.data.bookings[0].id).toBe(bookingAId);
      expect(myBookingsA.body.data.bookings[0].event.eventCode).toBe('EVT-HIST');

      // Owner can view booking details
      const ownerDetail = await request(app)
        .get(`/api/bookings/${bookingAId}`)
        .set('Authorization', `Bearer ${userA.token}`);
      expect(ownerDetail.status).toBe(200);

      // Admin can view booking details
      const adminDetail = await request(app)
        .get(`/api/bookings/${bookingAId}`)
        .set('Authorization', `Bearer ${admin.token}`);
      expect(adminDetail.status).toBe(200);

      // Another regular user is forbidden
      const otherDetail = await request(app)
        .get(`/api/bookings/${bookingAId}`)
        .set('Authorization', `Bearer ${userB.token}`);
      expect(otherDetail.status).toBe(403);
    });
  });

  describe('POST /api/bookings/:id/cancel (Rules 7, 8, 9, 10)', () => {
    it('cancels a valid booking, marks CANCELLED, and restores seats (Rule 9)', async () => {
      const owner = await createAuthenticatedUser({ role: Role.USER });
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-CANC-OK',
          name: 'Cancellable Concert',
          venue: 'Concert Hall',
          category: 'Concert',
          dateTime: futureDate(7),
          ticketPrice: '50.00',
          seatsAvailable: 10,
        },
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${owner.token}`)
        .send({ tickets: 4 });
      const bookingId = bookRes.body.data.booking.id as string;

      expect((await prisma.event.findUnique({ where: { id: event.id } }))?.seatsAvailable).toBe(6);

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${owner.token}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.data.booking.status).toBe(BookingStatus.CANCELLED);

      const restoredEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(restoredEvent?.seatsAvailable).toBe(10);
    });

    it('enforces Rule 7: rejects cancellation by a user who did not create the booking with 403', async () => {
      const owner = await createAuthenticatedUser({ role: Role.USER });
      const otherUser = await createAuthenticatedUser({ role: Role.USER });
      const admin = await createAuthenticatedUser({ role: Role.ADMIN });

      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-CANC-OWN',
          name: 'Owner Only Cancel',
          venue: 'Arena',
          category: 'Sports',
          dateTime: futureDate(5),
          ticketPrice: '45.00',
          seatsAvailable: 15,
        },
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${owner.token}`)
        .send({ tickets: 2 });
      const bookingId = bookRes.body.data.booking.id as string;

      const otherAttempt = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${otherUser.token}`);
      expect(otherAttempt.status).toBe(403);

      const adminAttempt = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${admin.token}`);
      expect(adminAttempt.status).toBe(403);

      // Booking stays CONFIRMED and seats stay deducted
      const unchangedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(unchangedEvent?.seatsAvailable).toBe(13);
    });

    it('enforces Rule 8: rejects cancellation after event start time with 400', async () => {
      const owner = await createAuthenticatedUser({ role: Role.USER });
      const startedEvent = await prisma.event.create({
        data: {
          eventCode: 'EVT-CANC-PAST',
          name: 'Started Event',
          venue: 'Stage 1',
          category: 'Theatre',
          dateTime: pastDate(1),
          ticketPrice: '40.00',
          seatsAvailable: 10,
        },
      });

      const booking = await prisma.booking.create({
        data: {
          userId: owner.user.id,
          eventId: startedEvent.id,
          tickets: 2,
          ticketPriceAtBooking: '40.00',
          totalPrice: '80.00',
          status: BookingStatus.CONFIRMED,
        },
      });

      const res = await request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${owner.token}`);

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('CANCELLATION_WINDOW_CLOSED');

      const unchangedEvent = await prisma.event.findUnique({ where: { id: startedEvent.id } });
      expect(unchangedEvent?.seatsAvailable).toBe(10);
    });

    it('enforces Rule 10: rejects double cancellation with 409 without double-restoring seats', async () => {
      const owner = await createAuthenticatedUser({ role: Role.USER });
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-NO-DBL',
          name: 'No Double Cancel',
          venue: 'Main Hall',
          category: 'Concert',
          dateTime: futureDate(6),
          ticketPrice: '55.00',
          seatsAvailable: 10,
        },
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${owner.token}`)
        .send({ tickets: 3 });
      const bookingId = bookRes.body.data.booking.id as string;

      const firstCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${owner.token}`);
      expect(firstCancel.status).toBe(200);

      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${owner.token}`);
      expect(secondCancel.status).toBe(409);
      expect(secondCancel.body.error.code).toBe('BOOKING_ALREADY_CANCELLED');

      // Seats restored strictly ONCE (back to 10, never 13)
      const finalEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(finalEvent?.seatsAvailable).toBe(10);
    });
  });

  describe('Rule 11: Concurrent Booking Safety (No Overselling)', () => {
    it('prevents overselling when 5 users concurrently request 2 tickets each on a 5-seat event', async () => {
      const users = await Promise.all(
        Array.from({ length: 5 }, (_, idx) =>
          createAuthenticatedUser({
            name: `Concurrent User ${idx + 1}`,
            email: `concurrent${idx + 1}@example.com`,
          }),
        ),
      );

      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-RACE-1',
          name: 'Limited VIP Session',
          venue: 'VIP Lounge',
          category: 'Concert',
          dateTime: futureDate(12),
          ticketPrice: '100.00',
          seatsAvailable: 5,
        },
      });

      const results = await Promise.all(
        users.map((u) =>
          request(app)
            .post(`/api/events/${event.id}/book`)
            .set('Authorization', `Bearer ${u.token}`)
            .send({ tickets: 2 }),
        ),
      );

      const succeeded = results.filter((r) => r.status === 201);
      const failedInsufficient = results.filter(
        (r) => r.status === 400 && r.body.error.code === 'INSUFFICIENT_SEATS',
      );

      expect(succeeded).toHaveLength(2);
      expect(failedInsufficient).toHaveLength(3);

      const finalEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(finalEvent?.seatsAvailable).toBe(1);

      const confirmedBookings = await prisma.booking.findMany({
        where: { eventId: event.id, status: BookingStatus.CONFIRMED },
      });
      expect(confirmedBookings).toHaveLength(2);
      expect(confirmedBookings.reduce((sum, b) => sum + b.tickets, 0)).toBe(4);
    });
  });
});
