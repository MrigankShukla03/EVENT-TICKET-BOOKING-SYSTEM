import { BookingStatus, Role } from '@prisma/client';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app';
import { prisma } from '../../config/prisma';
import { createAuthenticatedUser, resetDatabase } from '../helpers/testDb';

function futureDate(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
}

function pastDate(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}

describe('Events Management, Search & Add-Seats API', () => {
  const app = createApp();

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('POST /api/events', () => {
    it('allows ADMIN to create a new event', async () => {
      const admin = await createAuthenticatedUser({ role: Role.ADMIN });

      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({
          eventCode: 'EVT-2001',
          name: 'Midnight Synthwave Live',
          venue: 'The Fillmore Auditorium',
          category: 'Concert',
          dateTime: futureDate(10),
          ticketPrice: 49.5,
          seatsAvailable: 120,
        });

      expect(response.status).toBe(201);
      expect(response.body.data.event).toMatchObject({
        eventCode: 'EVT-2001',
        name: 'Midnight Synthwave Live',
        venue: 'The Fillmore Auditorium',
        category: 'Concert',
        ticketPrice: '49.50',
        seatsAvailable: 120,
      });
      expect(response.body.data.event.id).toBeTypeOf('string');
    });

    it('rejects event creation by a regular USER with 403', async () => {
      const regularUser = await createAuthenticatedUser({ role: Role.USER });

      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${regularUser.token}`)
        .send({
          eventCode: 'EVT-2002',
          name: 'Unauthorized Event',
          venue: 'Main Hall',
          category: 'Conference',
          dateTime: futureDate(5),
          ticketPrice: 25,
          seatsAvailable: 50,
        });

      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('FORBIDDEN');
    });

    it('rejects unauthenticated event creation with 401', async () => {
      const response = await request(app).post('/api/events').send({
        eventCode: 'EVT-2003',
        name: 'No Token Event',
        venue: 'Main Hall',
        category: 'Concert',
        dateTime: futureDate(5),
        ticketPrice: 25,
        seatsAvailable: 50,
      });

      expect(response.status).toBe(401);
    });

    it('enforces Rule 1: rejects duplicate eventCode (case-insensitive) with 409', async () => {
      const admin = await createAuthenticatedUser({ role: Role.ADMIN });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({
          eventCode: 'EVT-DUP-1',
          name: 'First Show',
          venue: 'Arena A',
          category: 'Concert',
          dateTime: futureDate(8),
          ticketPrice: 40,
          seatsAvailable: 100,
        });

      const duplicate = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({
          eventCode: 'evt-dup-1',
          name: 'Second Show',
          venue: 'Arena B',
          category: 'Concert',
          dateTime: futureDate(12),
          ticketPrice: 55,
          seatsAvailable: 80,
        });

      expect(duplicate.status).toBe(409);
      expect(duplicate.body.error.code).toBe('DUPLICATE_EVENT_CODE');
    });

    it('rejects negative ticket price or fractional seats with 400', async () => {
      const admin = await createAuthenticatedUser({ role: Role.ADMIN });

      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({
          eventCode: 'EVT-BAD-1',
          name: 'Broken Event',
          venue: 'Arena',
          category: 'Sports',
          dateTime: futureDate(5),
          ticketPrice: -10,
          seatsAvailable: 12.5,
        });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('GET /api/events & GET /api/events/:id', () => {
    it('lists only upcoming events by default for authenticated users with pagination metadata', async () => {
      const user = await createAuthenticatedUser({ role: Role.USER });

      await prisma.event.createMany({
        data: [
          {
            eventCode: 'EVT-PAST',
            name: 'Past Concert',
            venue: 'Old Hall',
            category: 'Concert',
            dateTime: new Date(pastDate(2)),
            ticketPrice: '30.00',
            seatsAvailable: 10,
          },
          {
            eventCode: 'EVT-SOON',
            name: 'Soon Conference',
            venue: 'Tech Center',
            category: 'Conference',
            dateTime: new Date(futureDate(3)),
            ticketPrice: '99.00',
            seatsAvailable: 50,
          },
          {
            eventCode: 'EVT-LATER',
            name: 'Later Theatre',
            venue: 'Grand Theatre',
            category: 'Theatre',
            dateTime: new Date(futureDate(15)),
            ticketPrice: '75.00',
            seatsAvailable: 80,
          },
        ],
      });

      const response = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${user.token}`);

      expect(response.status).toBe(200);
      expect(response.body.data.events).toHaveLength(2);
      expect(response.body.data.events[0].eventCode).toBe('EVT-SOON');
      expect(response.body.data.events[1].eventCode).toBe('EVT-LATER');
      expect(response.body.meta).toMatchObject({
        page: 1,
        total: 2,
        totalPages: 1,
      });
    });

    it('rejects unauthenticated GET /api/events with 401', async () => {
      const response = await request(app).get('/api/events');
      expect(response.status).toBe(401);
    });

    it('returns a single event by ID via GET /api/events/:id and 404 when missing', async () => {
      const user = await createAuthenticatedUser({ role: Role.USER });
      const created = await prisma.event.create({
        data: {
          eventCode: 'EVT-ONE',
          name: 'Single Event',
          venue: 'Venue One',
          category: 'Sports',
          dateTime: new Date(futureDate(6)),
          ticketPrice: '60.00',
          seatsAvailable: 40,
        },
      });

      const found = await request(app)
        .get(`/api/events/${created.id}`)
        .set('Authorization', `Bearer ${user.token}`);
      expect(found.status).toBe(200);
      expect(found.body.data.event.eventCode).toBe('EVT-ONE');

      const missing = await request(app)
        .get('/api/events/00000000-0000-0000-0000-000000000000')
        .set('Authorization', `Bearer ${user.token}`);
      expect(missing.status).toBe(404);
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      await prisma.event.createMany({
        data: [
          {
            eventCode: 'EVT-S1',
            name: 'Jazz Night Under Stars',
            venue: 'SFJAZZ Center',
            category: 'Concert',
            dateTime: new Date(futureDate(5)),
            ticketPrice: '45.00',
            seatsAvailable: 60,
          },
          {
            eventCode: 'EVT-S2',
            name: 'Cloud Architecture Summit',
            venue: 'Moscone West',
            category: 'Conference',
            dateTime: new Date(futureDate(15)),
            ticketPrice: '150.00',
            seatsAvailable: 200,
          },
          {
            eventCode: 'EVT-S3',
            name: 'Championship Finals',
            venue: 'Chase Center',
            category: 'Sports',
            dateTime: new Date(futureDate(25)),
            ticketPrice: '95.00',
            seatsAvailable: 100,
          },
        ],
      });
    });

    it('filters by name, venue, category, date range, and price range', async () => {
      const user = await createAuthenticatedUser({ role: Role.USER });

      const byName = await request(app)
        .get('/api/events/search?name=jazz')
        .set('Authorization', `Bearer ${user.token}`);
      expect(byName.status).toBe(200);
      expect(byName.body.data.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'EVT-S1',
      ]);

      const byVenue = await request(app)
        .get('/api/events/search?venue=moscone')
        .set('Authorization', `Bearer ${user.token}`);
      expect(byVenue.status).toBe(200);
      expect(byVenue.body.data.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'EVT-S2',
      ]);

      const byCategory = await request(app)
        .get('/api/events/search?category=sports')
        .set('Authorization', `Bearer ${user.token}`);
      expect(byCategory.status).toBe(200);
      expect(byCategory.body.data.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'EVT-S3',
      ]);

      const byDateRange = await request(app)
        .get(
          `/api/events/search?dateFrom=${encodeURIComponent(futureDate(10))}&dateTo=${encodeURIComponent(futureDate(20))}`,
        )
        .set('Authorization', `Bearer ${user.token}`);
      expect(byDateRange.status).toBe(200);
      expect(byDateRange.body.data.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'EVT-S2',
      ]);

      const byPriceRange = await request(app)
        .get('/api/events/search?minPrice=50&maxPrice=120')
        .set('Authorization', `Bearer ${user.token}`);
      expect(byPriceRange.status).toBe(200);
      expect(byPriceRange.body.data.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'EVT-S3',
      ]);
    });

    it('rejects invalid price range where minPrice exceeds maxPrice with 400', async () => {
      const user = await createAuthenticatedUser({ role: Role.USER });

      const response = await request(app)
        .get('/api/events/search?minPrice=200&maxPrice=50')
        .set('Authorization', `Bearer ${user.token}`);

      expect(response.status).toBe(400);
    });
  });

  describe('PUT /api/events/:id', () => {
    it('allows ADMIN to update event details and keep its own eventCode', async () => {
      const admin = await createAuthenticatedUser({ role: Role.ADMIN });
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-UPD-1',
          name: 'Original Title',
          venue: 'Old Venue',
          category: 'Theatre',
          dateTime: new Date(futureDate(10)),
          ticketPrice: '50.00',
          seatsAvailable: 70,
        },
      });

      const response = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${admin.token}`)
        .send({
          eventCode: 'EVT-UPD-1',
          name: 'Updated Title',
          ticketPrice: 65.25,
        });

      expect(response.status).toBe(200);
      expect(response.body.data.event).toMatchObject({
        eventCode: 'EVT-UPD-1',
        name: 'Updated Title',
        ticketPrice: '65.25',
      });
    });

    it('enforces Rule 1 on update: rejects changing eventCode to another existing event code with 409', async () => {
      const admin = await createAuthenticatedUser({ role: Role.ADMIN });
      const first = await prisma.event.create({
        data: {
          eventCode: 'EVT-A',
          name: 'Event A',
          venue: 'Venue A',
          category: 'Concert',
          dateTime: new Date(futureDate(10)),
          ticketPrice: '40.00',
          seatsAvailable: 50,
        },
      });
      const second = await prisma.event.create({
        data: {
          eventCode: 'EVT-B',
          name: 'Event B',
          venue: 'Venue B',
          category: 'Concert',
          dateTime: new Date(futureDate(12)),
          ticketPrice: '40.00',
          seatsAvailable: 50,
        },
      });

      const response = await request(app)
        .put(`/api/events/${second.id}`)
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ eventCode: first.eventCode.toLowerCase() });

      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('DUPLICATE_EVENT_CODE');
    });

    it('rejects update by regular USER with 403', async () => {
      const user = await createAuthenticatedUser({ role: Role.USER });
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-NO-UPD',
          name: 'Locked Event',
          venue: 'Hall',
          category: 'Concert',
          dateTime: new Date(futureDate(5)),
          ticketPrice: '30.00',
          seatsAvailable: 30,
        },
      });

      const response = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${user.token}`)
        .send({ name: 'Hacked Name' });

      expect(response.status).toBe(403);
    });
  });

  describe('DELETE /api/events/:id (Strict Option 4A Integrity)', () => {
    it('deletes an event with zero bookings when requested by ADMIN', async () => {
      const admin = await createAuthenticatedUser({ role: Role.ADMIN });
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-DEL-0',
          name: 'Removable Event',
          venue: 'Studio',
          category: 'Workshop',
          dateTime: new Date(futureDate(8)),
          ticketPrice: '20.00',
          seatsAvailable: 25,
        },
      });

      const response = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${admin.token}`);

      expect(response.status).toBe(200);
      expect(response.body.data.deletedEventId).toBe(event.id);

      const getAfter = await request(app)
        .get(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${admin.token}`);
      expect(getAfter.status).toBe(404);
    });

    it('rejects deletion with 409 Conflict when confirmed bookings exist', async () => {
      const admin = await createAuthenticatedUser({ role: Role.ADMIN });
      const customer = await createAuthenticatedUser({ role: Role.USER });
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-DEL-CONF',
          name: 'Active Booked Event',
          venue: 'Main Arena',
          category: 'Concert',
          dateTime: new Date(futureDate(10)),
          ticketPrice: '50.00',
          seatsAvailable: 98,
        },
      });

      await prisma.booking.create({
        data: {
          userId: customer.user.id,
          eventId: event.id,
          tickets: 2,
          ticketPriceAtBooking: '50.00',
          totalPrice: '100.00',
          status: BookingStatus.CONFIRMED,
        },
      });

      const response = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${admin.token}`);

      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('EVENT_HAS_CONFIRMED_BOOKINGS');

      const stillExists = await prisma.event.findUnique({ where: { id: event.id } });
      expect(stillExists).not.toBeNull();
      expect(stillExists?.deletedAt).toBeNull();
    });

    it('allows deletion when only cancelled bookings exist and preserves cancelled booking history', async () => {
      const admin = await createAuthenticatedUser({ role: Role.ADMIN });
      const customer = await createAuthenticatedUser({ role: Role.USER });
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-DEL-CANC',
          name: 'Cancelled History Event',
          venue: 'Town Hall',
          category: 'Conference',
          dateTime: new Date(futureDate(12)),
          ticketPrice: '75.00',
          seatsAvailable: 50,
        },
      });

      const cancelledBooking = await prisma.booking.create({
        data: {
          userId: customer.user.id,
          eventId: event.id,
          tickets: 3,
          ticketPriceAtBooking: '75.00',
          totalPrice: '225.00',
          status: BookingStatus.CANCELLED,
        },
      });

      const response = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${admin.token}`);

      expect(response.status).toBe(200);

      // Event is hidden from active event queries
      const getAfter = await request(app)
        .get(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${admin.token}`);
      expect(getAfter.status).toBe(404);

      // Cancelled booking history is preserved in PostgreSQL (never cascade-deleted)
      const preservedBooking = await prisma.booking.findUnique({
        where: { id: cancelledBooking.id },
        include: { event: true },
      });
      expect(preservedBooking).not.toBeNull();
      expect(preservedBooking?.status).toBe(BookingStatus.CANCELLED);
      expect(preservedBooking?.event.eventCode).toBe('EVT-DEL-CANC');
    });

    it('rejects deletion by regular USER with 403', async () => {
      const user = await createAuthenticatedUser({ role: Role.USER });
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-NO-DEL',
          name: 'Protected Event',
          venue: 'Arena',
          category: 'Sports',
          dateTime: new Date(futureDate(7)),
          ticketPrice: '40.00',
          seatsAvailable: 20,
        },
      });

      const response = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${user.token}`);

      expect(response.status).toBe(403);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('allows ADMIN to add seats atomically', async () => {
      const admin = await createAuthenticatedUser({ role: Role.ADMIN });
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-SEATS',
          name: 'Expanding Event',
          venue: 'Grand Hall',
          category: 'Concert',
          dateTime: new Date(futureDate(9)),
          ticketPrice: '55.00',
          seatsAvailable: 20,
        },
      });

      const response = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ seats: 50 });

      expect(response.status).toBe(200);
      expect(response.body.data.event.seatsAvailable).toBe(70);
    });

    it('rejects non-positive or non-integer seat additions with 400', async () => {
      const admin = await createAuthenticatedUser({ role: Role.ADMIN });
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-SEATS-BAD',
          name: 'Seat Validation Event',
          venue: 'Hall',
          category: 'Concert',
          dateTime: new Date(futureDate(9)),
          ticketPrice: '55.00',
          seatsAvailable: 20,
        },
      });

      for (const payload of [{ seats: 0 }, { seats: -5 }, { seats: 2.5 }, {}]) {
        const res = await request(app)
          .post(`/api/events/${event.id}/add-seats`)
          .set('Authorization', `Bearer ${admin.token}`)
          .send(payload);
        expect(res.status).toBe(400);
      }
    });

    it('rejects add-seats by regular USER with 403', async () => {
      const user = await createAuthenticatedUser({ role: Role.USER });
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-SEATS-USER',
          name: 'User Add Seats Attempt',
          venue: 'Hall',
          category: 'Concert',
          dateTime: new Date(futureDate(9)),
          ticketPrice: '55.00',
          seatsAvailable: 20,
        },
      });

      const response = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${user.token}`)
        .send({ seats: 10 });

      expect(response.status).toBe(403);
    });
  });
});
