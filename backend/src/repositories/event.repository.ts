import { BookingStatus, type Prisma, type Event } from '@prisma/client';
import { prisma } from '../config/prisma';
import { ConflictError, NotFoundError } from '../errors/AppError';
import { toMoneyDecimal } from '../utils/money';
import type {
  CreateEventInput,
  ListEventsQuery,
  SearchEventsQuery,
  UpdateEventInput,
} from '../validators/event.validator';

export interface PaginatedEventsResult {
  events: Event[];
  total: number;
}

export class EventRepository {
  async findActiveById(id: string): Promise<Event | null> {
    return prisma.event.findFirst({
      where: { id, deletedAt: null },
    });
  }

  async findActiveByCodeInsensitive(eventCode: string, excludeId?: string): Promise<Event | null> {
    return prisma.event.findFirst({
      where: {
        deletedAt: null,
        eventCode: {
          equals: eventCode.trim(),
          mode: 'insensitive',
        },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });
  }

  async create(input: CreateEventInput): Promise<Event> {
    return prisma.event.create({
      data: {
        eventCode: input.eventCode,
        name: input.name,
        venue: input.venue,
        category: input.category,
        dateTime: input.dateTime,
        ticketPrice: toMoneyDecimal(input.ticketPrice),
        seatsAvailable: input.seatsAvailable,
      },
    });
  }

  async list(query: ListEventsQuery): Promise<PaginatedEventsResult> {
    const where: Prisma.EventWhereInput = {
      deletedAt: null,
      ...(query.includePast ? {} : { dateTime: { gt: new Date() } }),
    };

    const [events, total] = await Promise.all([
      prisma.event.findMany({
        where,
        orderBy: { [query.sortBy]: query.sortOrder },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.event.count({ where }),
    ]);

    return { events, total };
  }

  async search(query: SearchEventsQuery): Promise<PaginatedEventsResult> {
    const dateFilter: Prisma.DateTimeFilter = {};
    if (query.dateFrom) {
      dateFilter.gte = query.dateFrom;
    } else if (!query.includePast && !query.dateTo) {
      dateFilter.gt = new Date();
    }
    if (query.dateTo) {
      dateFilter.lte = query.dateTo;
    }

    const priceFilter: Prisma.DecimalFilter = {};
    if (query.minPrice !== undefined) {
      priceFilter.gte = toMoneyDecimal(query.minPrice);
    }
    if (query.maxPrice !== undefined) {
      priceFilter.lte = toMoneyDecimal(query.maxPrice);
    }

    const where: Prisma.EventWhereInput = {
      deletedAt: null,
      ...(query.name ? { name: { contains: query.name, mode: 'insensitive' } } : {}),
      ...(query.venue ? { venue: { contains: query.venue, mode: 'insensitive' } } : {}),
      ...(query.category ? { category: { equals: query.category, mode: 'insensitive' } } : {}),
      ...(Object.keys(dateFilter).length > 0 ? { dateTime: dateFilter } : {}),
      ...(Object.keys(priceFilter).length > 0 ? { ticketPrice: priceFilter } : {}),
    };

    const [events, total] = await Promise.all([
      prisma.event.findMany({
        where,
        orderBy: { [query.sortBy]: query.sortOrder },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.event.count({ where }),
    ]);

    return { events, total };
  }

  async update(id: string, input: UpdateEventInput): Promise<Event> {
    return prisma.event.update({
      where: { id },
      data: {
        ...(input.eventCode !== undefined ? { eventCode: input.eventCode } : {}),
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.venue !== undefined ? { venue: input.venue } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.dateTime !== undefined ? { dateTime: input.dateTime } : {}),
        ...(input.ticketPrice !== undefined
          ? { ticketPrice: toMoneyDecimal(input.ticketPrice) }
          : {}),
        ...(input.seatsAvailable !== undefined ? { seatsAvailable: input.seatsAvailable } : {}),
      },
    });
  }

  /**
   * Option 4A Strict Integrity Delete:
   * - Rejects with 409 Conflict if any CONFIRMED bookings exist.
   * - Soft-deletes (`deletedAt = NOW()`) if historical CANCELLED bookings exist
   *   so booking history is preserved without cascade-deleting records.
   * - Hard-deletes only when zero bookings reference the event.
   */
  async deleteStrict(id: string): Promise<{ deletedEventId: string; preservedHistory: boolean }> {
    return prisma.$transaction(async (tx) => {
      const event = await tx.event.findFirst({
        where: { id, deletedAt: null },
      });

      if (!event) {
        throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
      }

      const confirmedCount = await tx.booking.count({
        where: { eventId: id, status: BookingStatus.CONFIRMED },
      });

      if (confirmedCount > 0) {
        throw new ConflictError(
          `Cannot delete event "${event.eventCode}" because it has ${confirmedCount} confirmed booking(s).`,
          'EVENT_HAS_CONFIRMED_BOOKINGS',
        );
      }

      const totalBookings = await tx.booking.count({
        where: { eventId: id },
      });

      if (totalBookings > 0) {
        await tx.event.update({
          where: { id },
          data: { deletedAt: new Date() },
        });
        return { deletedEventId: id, preservedHistory: true };
      }

      await tx.event.delete({ where: { id } });
      return { deletedEventId: id, preservedHistory: false };
    });
  }

  async addSeatsAtomic(id: string, seatsToAdd: number): Promise<Event> {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.event.findFirst({
        where: { id, deletedAt: null },
      });

      if (!existing) {
        throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
      }

      return tx.event.update({
        where: { id },
        data: {
          seatsAvailable: {
            increment: seatsToAdd,
          },
        },
      });
    });
  }
}

export const eventRepository = new EventRepository();
