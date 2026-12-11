import type { BookingItem, BookingStatus } from '../types/api';
import { apiClient } from './apiClient';

export const bookingsApi = {
  async bookEvent(eventId: string, tickets: number): Promise<BookingItem> {
    const res = await apiClient.post<{ data: { booking: BookingItem } }>(
      `/events/${eventId}/book`,
      { tickets },
    );
    return res.data.data.booking;
  },

  async getMyBookings(status?: BookingStatus): Promise<BookingItem[]> {
    const res = await apiClient.get<{ data: { bookings: BookingItem[] } }>('/bookings/me', {
      params: status ? { status } : undefined,
    });
    return res.data.data.bookings;
  },

  async getById(id: string): Promise<BookingItem> {
    const res = await apiClient.get<{ data: { booking: BookingItem } }>(`/bookings/${id}`);
    return res.data.data.booking;
  },

  async cancelBooking(id: string): Promise<BookingItem> {
    const res = await apiClient.post<{ data: { booking: BookingItem } }>(`/bookings/${id}/cancel`);
    return res.data.data.booking;
  },
};
