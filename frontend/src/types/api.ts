export type Role = 'USER' | 'ADMIN';
export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
  updatedAt: string;
}

export interface EventItem {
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

export interface BookingItem {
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

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AdminDashboardData {
  stats: {
    totalEvents: number;
    totalUpcomingEvents: number;
    soldOutUpcomingEvents: number;
    totalSeatsAvailable: number;
    totalConfirmedBookings: number;
    totalCancelledBookings: number;
    totalTicketsSold: number;
    grossConfirmedRevenue: string;
  };
  lowCapacityEvents: EventItem[];
  recentBookings: BookingItem[];
}

export interface ApiErrorPayload {
  error: {
    code: string;
    message: string;
    details?: Array<{ path: string; message: string }>;
  };
}
