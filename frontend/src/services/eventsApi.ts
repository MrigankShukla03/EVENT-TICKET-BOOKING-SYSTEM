import type { EventItem, PaginationMeta } from '../types/api';
import { apiClient } from './apiClient';

export interface EventSearchParams {
  name?: string;
  venue?: string;
  category?: string;
  dateFrom?: string;
  dateTo?: string;
  minPrice?: string;
  maxPrice?: string;
  page?: number;
  limit?: number;
  sortBy?: 'dateTime' | 'ticketPrice' | 'name' | 'seatsAvailable' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
  includePast?: boolean;
}

export interface EventMutationPayload {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number | string;
  seatsAvailable: number;
}

export const eventsApi = {
  async list(params?: {
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    includePast?: boolean;
  }): Promise<{ events: EventItem[]; meta: PaginationMeta }> {
    const res = await apiClient.get<{ data: { events: EventItem[] }; meta: PaginationMeta }>(
      '/events',
      {
        params: {
          ...params,
          ...(params?.includePast !== undefined ? { includePast: String(params.includePast) } : {}),
        },
      },
    );
    return { events: res.data.data.events, meta: res.data.meta };
  },

  async search(params: EventSearchParams): Promise<{ events: EventItem[]; meta: PaginationMeta }> {
    const cleaned = Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== undefined && value !== ''),
    );
    if (cleaned.includePast !== undefined) {
      cleaned.includePast = String(cleaned.includePast);
    }

    const res = await apiClient.get<{ data: { events: EventItem[] }; meta: PaginationMeta }>(
      '/events/search',
      { params: cleaned },
    );
    return { events: res.data.data.events, meta: res.data.meta };
  },

  async getById(id: string): Promise<EventItem> {
    const res = await apiClient.get<{ data: { event: EventItem } }>(`/events/${id}`);
    return res.data.data.event;
  },

  async create(payload: EventMutationPayload): Promise<EventItem> {
    const res = await apiClient.post<{ data: { event: EventItem } }>('/events', payload);
    return res.data.data.event;
  },

  async update(id: string, payload: Partial<EventMutationPayload>): Promise<EventItem> {
    const res = await apiClient.put<{ data: { event: EventItem } }>(`/events/${id}`, payload);
    return res.data.data.event;
  },

  async remove(id: string): Promise<{ deletedEventId: string; message: string }> {
    const res = await apiClient.delete<{ data: { deletedEventId: string; message: string } }>(
      `/events/${id}`,
    );
    return res.data.data;
  },

  async addSeats(id: string, seats: number): Promise<EventItem> {
    const res = await apiClient.post<{ data: { event: EventItem } }>(`/events/${id}/add-seats`, {
      seats,
    });
    return res.data.data.event;
  },
};
