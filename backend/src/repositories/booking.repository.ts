import { BookingStatus, type Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../errors/AppError';
import { calculateTotalPrice, toMoneyDecimal } from '../utils/money';

export type BookingWithRelations = Prisma.BookingGetPayload<{
  include: {
    event: true;
    user: {
      select: {
        id: true;
        name: true;
        email: true;
        role: true;
      };
    };
  };
}>;

interface LockedEventRow {
  id: string;
  date_time: Date;
  ticket_price: Prisma.Decimal | string;
  seats_available: number;
}

interface LockedBookingRow {
  id: string;
  user_id: string;
  event_id: string;
  tickets: number;
  status: BookingStatus;
}

const bookingRelationsInclude = {
  event: true,
  user: {
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
    },
  },
} as const;

export class BookingRepository {
  /**
   * Rule 11 Atomic Booking Transaction:
   * Acquires a PostgreSQL FOR UPDATE row lock on the target event so concurrent
   * booking attempts are serialized cleanly with zero overselling.
   */
  async createBookingAtomic(
    userId: string,
    eventId: string,
    tickets: number,
  ): Promise<BookingWithRelations> {
    return prisma.$transaction(async (tx) => {
      const lockedEvents = await tx.$queryRaw<LockedEventRow[]>`
        SELECT id, date_time, ticket_price, seats_available
        FROM "events"
        WHERE id = ${eventId}::uuid AND deleted_at IS NULL
        FOR UPDATE
      `;

      const event = lockedEvents[0];
      if (!event) {
        throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
      }

      // Rule 4: No past events
      if (new Date(event.date_time) <= new Date()) {
        throw new BadRequestError(
          'Cannot book tickets for an event that has already started',
          'EVENT_ALREADY_STARTED',
        );
      }

      // Rule 3: Sufficient available seats
      if (tickets > event.seats_available) {
        throw new BadRequestError(
          `Only ${event.seats_available} seat(s) available for this event`,
          'INSUFFICIENT_SEATS',
        );
      }

      // Rule 6: Decimal-safe total price locked at booking time
      const unitPrice = toMoneyDecimal(event.ticket_price);
      const totalPrice = calculateTotalPrice(unitPrice, tickets);

      await tx.event.update({
        where: { id: eventId },
        data: {
          seatsAvailable: {
            decrement: tickets,
          },
        },
      });

      return tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          ticketPriceAtBooking: unitPrice,
          totalPrice,
          status: BookingStatus.CONFIRMED,
        },
        include: bookingRelationsInclude,
      });
    });
  }

  /**
   * Rules 7, 8, 9, 10, 11 Atomic Cancellation Transaction:
   * Locks both the booking and its event row to prevent double-cancellation races
   * and restore seats atomically.
   */
  async cancelBookingAtomic(
    bookingId: string,
    requesterUserId: string,
  ): Promise<BookingWithRelations> {
    return prisma.$transaction(async (tx) => {
      const lockedBookings = await tx.$queryRaw<LockedBookingRow[]>`
        SELECT id, user_id, event_id, tickets, status
        FROM "bookings"
        WHERE id = ${bookingId}::uuid
        FOR UPDATE
      `;

      const booking = lockedBookings[0];
      if (!booking) {
        throw new NotFoundError('Booking not found', 'BOOKING_NOT_FOUND');
      }

      // Rule 7: Strictly owner-only cancellation
      if (booking.user_id !== requesterUserId) {
        throw new ForbiddenError(
          'Only the user who created this booking can cancel it',
          'FORBIDDEN',
        );
      }

      // Rule 10: No double cancellation
      if (booking.status === BookingStatus.CANCELLED) {
        throw new ConflictError(
          'This booking has already been cancelled',
          'BOOKING_ALREADY_CANCELLED',
        );
      }

      const lockedEvents = await tx.$queryRaw<Array<{ id: string; date_time: Date }>>`
        SELECT id, date_time
        FROM "events"
        WHERE id = ${booking.event_id}::uuid
        FOR UPDATE
      `;

      const event = lockedEvents[0];
      if (!event) {
        throw new NotFoundError('Associated event not found', 'EVENT_NOT_FOUND');
      }

      // Rule 8: Cancellation permitted only before event starts
      if (new Date(event.date_time) <= new Date()) {
        throw new BadRequestError(
          'Cancellation is not allowed after the event has started',
          'CANCELLATION_WINDOW_CLOSED',
        );
      }

      // Rule 9: Restore booked tickets to event seatsAvailable
      await tx.event.update({
        where: { id: booking.event_id },
        data: {
          seatsAvailable: {
            increment: booking.tickets,
          },
        },
      });

      return tx.booking.update({
        where: { id: bookingId },
        data: { status: BookingStatus.CANCELLED },
        include: bookingRelationsInclude,
      });
    });
  }

  async findByUserId(userId: string, status?: BookingStatus): Promise<BookingWithRelations[]> {
    return prisma.booking.findMany({
      where: {
        userId,
        ...(status ? { status } : {}),
      },
      include: bookingRelationsInclude,
      orderBy: { bookingDateTime: 'desc' },
    });
  }

  async findById(id: string): Promise<BookingWithRelations | null> {
    return prisma.booking.findUnique({
      where: { id },
      include: bookingRelationsInclude,
    });
  }
}

export const bookingRepository = new BookingRepository();
