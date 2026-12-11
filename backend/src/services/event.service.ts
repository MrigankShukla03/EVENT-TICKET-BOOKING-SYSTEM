import type { Event } from '@prisma/client';
import { ConflictError, NotFoundError } from '../errors/AppError';
import { eventRepository, type EventRepository } from '../repositories/event.repository';
import { formatMoney } from '../utils/money';
import type {
  AddSeatsInput,
  CreateEventInput,
  ListEventsQuery,
  SearchEventsQuery,
  UpdateEventInput,
} from '../validators/event.validator';

export interface EventDto {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: string;
  seatsAvailable: number;
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export function toEventDto(event: Event): EventDto {
  return {
    id: event.id,
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    dateTime: event.dateTime.toISOString(),
    ticketPrice: formatMoney(event.ticketPrice),
    seatsAvailable: event.seatsAvailable,
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
  };
}

export class EventService {
  constructor(private readonly events: EventRepository = eventRepository) {}

  async createEvent(input: CreateEventInput): Promise<EventDto> {
    const duplicate = await this.events.findActiveByCodeInsensitive(input.eventCode);
    if (duplicate) {
      throw new ConflictError(
        `Event code "${input.eventCode}" is already in use by another event`,
        'DUPLICATE_EVENT_CODE',
      );
    }

    const created = await this.events.create(input);
    return toEventDto(created);
  }

  async listEvents(query: ListEventsQuery): Promise<{ events: EventDto[]; meta: PaginationMeta }> {
    const { events, total } = await this.events.list(query);
    return {
      events: events.map(toEventDto),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }

  async searchEvents(
    query: SearchEventsQuery,
  ): Promise<{ events: EventDto[]; meta: PaginationMeta }> {
    const { events, total } = await this.events.search(query);
    return {
      events: events.map(toEventDto),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }

  async getEventById(id: string): Promise<EventDto> {
    const event = await this.events.findActiveById(id);
    if (!event) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }
    return toEventDto(event);
  }

  async updateEvent(id: string, input: UpdateEventInput): Promise<EventDto> {
    const existing = await this.events.findActiveById(id);
    if (!existing) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }

    if (input.eventCode) {
      const duplicate = await this.events.findActiveByCodeInsensitive(input.eventCode, id);
      if (duplicate) {
        throw new ConflictError(
          `Event code "${input.eventCode}" is already in use by another event`,
          'DUPLICATE_EVENT_CODE',
        );
      }
    }

    const updated = await this.events.update(id, input);
    return toEventDto(updated);
  }

  async deleteEvent(id: string): Promise<{ deletedEventId: string; message: string }> {
    const result = await this.events.deleteStrict(id);
    return {
      deletedEventId: result.deletedEventId,
      message: result.preservedHistory
        ? 'Event removed from active listings while preserving cancelled booking history'
        : 'Event deleted successfully',
    };
  }

  async addSeats(id: string, input: AddSeatsInput): Promise<EventDto> {
    const updated = await this.events.addSeatsAtomic(id, input.seats);
    return toEventDto(updated);
  }
}

export const eventService = new EventService();
