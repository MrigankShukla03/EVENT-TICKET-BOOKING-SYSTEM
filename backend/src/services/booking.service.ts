import { Role, type BookingStatus } from '@prisma/client';
import { ForbiddenError, NotFoundError } from '../errors/AppError';
import {
  bookingRepository,
  type BookingRepository,
  type BookingWithRelations,
} from '../repositories/booking.repository';
import { formatMoney } from '../utils/money';

export interface BookingDto {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  ticketPriceAtBooking: string;
  totalPrice: string;
  bookingDateTime: string;
  status: BookingStatus;
  createdAt: string;
  updatedAt: string;
  event: {
    id: string;
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    dateTime: string;
    ticketPrice: string;
    seatsAvailable: number;
    isDeleted: boolean;
  };
  user: {
    id: string;
    name: string;
    email: string;
    role: Role;
  };
}

export function toBookingDto(booking: BookingWithRelations): BookingDto {
  return {
    id: booking.id,
    userId: booking.userId,
    eventId: booking.eventId,
    tickets: booking.tickets,
    ticketPriceAtBooking: formatMoney(booking.ticketPriceAtBooking),
    totalPrice: formatMoney(booking.totalPrice),
    bookingDateTime: booking.bookingDateTime.toISOString(),
    status: booking.status,
    createdAt: booking.createdAt.toISOString(),
    updatedAt: booking.updatedAt.toISOString(),
    event: {
      id: booking.event.id,
      eventCode: booking.event.eventCode,
      name: booking.event.name,
      venue: booking.event.venue,
      category: booking.event.category,
      dateTime: booking.event.dateTime.toISOString(),
      ticketPrice: formatMoney(booking.event.ticketPrice),
      seatsAvailable: booking.event.seatsAvailable,
      isDeleted: booking.event.deletedAt !== null,
    },
    user: {
      id: booking.user.id,
      name: booking.user.name,
      email: booking.user.email,
      role: booking.user.role,
    },
  };
}

export class BookingService {
  constructor(private readonly bookings: BookingRepository = bookingRepository) {}

  async bookTickets(userId: string, eventId: string, tickets: number): Promise<BookingDto> {
    const booking = await this.bookings.createBookingAtomic(userId, eventId, tickets);
    return toBookingDto(booking);
  }

  async getMyBookings(userId: string, status?: BookingStatus): Promise<BookingDto[]> {
    const bookings = await this.bookings.findByUserId(userId, status);
    return bookings.map(toBookingDto);
  }

  async getBookingById(
    bookingId: string,
    requester: { id: string; role: Role },
  ): Promise<BookingDto> {
    const booking = await this.bookings.findById(bookingId);
    if (!booking) {
      throw new NotFoundError('Booking not found', 'BOOKING_NOT_FOUND');
    }

    if (booking.userId !== requester.id && requester.role !== Role.ADMIN) {
      throw new ForbiddenError('You do not have permission to view this booking', 'FORBIDDEN');
    }

    return toBookingDto(booking);
  }

  async cancelBooking(bookingId: string, requesterUserId: string): Promise<BookingDto> {
    const cancelled = await this.bookings.cancelBookingAtomic(bookingId, requesterUserId);
    return toBookingDto(cancelled);
  }
}

export const bookingService = new BookingService();
