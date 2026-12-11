import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminRoute } from '../components/routing/RouteGuards';
import { AuthContext, type AuthContextValue } from '../context/authContextValue';
import { BookingConfirmationPage } from '../pages/BookingConfirmationPage';
import { BookingDetailsPage } from '../pages/BookingDetailsPage';
import { MyBookingsPage } from '../pages/MyBookingsPage';
import { bookingsApi } from '../services/bookingsApi';
import type { BookingItem, Role } from '../types/api';

vi.mock('../services/bookingsApi', () => ({
  bookingsApi: {
    getMyBookings: vi.fn(),
    getById: vi.fn(),
    cancelBooking: vi.fn(),
  },
}));

function makeAuthContext(role: Role): AuthContextValue {
  return {
    user: {
      id: 'user-1',
      name: role === 'ADMIN' ? 'Admin User' : 'Regular User',
      email: 'user@stagepass.local',
      role,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    isLoading: false,
    isAuthenticated: true,
    isAdmin: role === 'ADMIN',
    sessionNotice: null,
    clearSessionNotice: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  };
}

function makeBooking(overrides?: Partial<BookingItem>): BookingItem {
  return {
    id: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
    userId: 'user-1',
    eventId: 'evt-1',
    tickets: 2,
    ticketPriceAtBooking: '1499.00',
    totalPrice: '2998.00',
    bookingDateTime: new Date().toISOString(),
    status: 'CONFIRMED',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    event: {
      id: 'evt-1',
      eventCode: 'EVT-1042',
      name: 'Midnight Synthwave Live',
      venue: 'Royal Opera House, Mumbai',
      category: 'Concert',
      dateTime: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
      ticketPrice: '1999.00',
      seatsAvailable: 20,
      isDeleted: false,
    },
    user: { id: 'user-1', name: 'Regular User', email: 'user@stagepass.local', role: 'USER' },
    ...overrides,
  };
}

describe('My Bookings, Confirmation, Details & Admin Access Controls', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('displays user bookings with INR total, booked timestamp, and cancels via confirmation modal', async () => {
    const user = userEvent.setup();
    const upcomingBooking = makeBooking();
    const cancelledBooking = makeBooking({ status: 'CANCELLED' });

    vi.mocked(bookingsApi.getMyBookings)
      .mockResolvedValueOnce([upcomingBooking])
      .mockResolvedValueOnce([cancelledBooking]);
    vi.mocked(bookingsApi.cancelBooking).mockResolvedValueOnce(cancelledBooking);

    render(
      <MemoryRouter initialEntries={['/bookings']}>
        <MyBookingsPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Midnight Synthwave Live')).toBeInTheDocument();
    expect(screen.getByText(/₹\s?2,998\.00/)).toBeInTheDocument();
    expect(screen.getByText(/Booked on:/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Cancel$/i }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Confirm Cancellation/i }));

    await waitFor(() => {
      expect(bookingsApi.cancelBooking).toHaveBeenCalledWith(upcomingBooking.id);
    });
    expect(await screen.findByText(/seat\(s\) restored/i)).toBeInTheDocument();
  });

  it('renders BookingConfirmationPage with booking reference and View My Bookings link', async () => {
    const booking = makeBooking();
    vi.mocked(bookingsApi.getById).mockResolvedValueOnce(booking);

    render(
      <MemoryRouter initialEntries={[`/bookings/${booking.id}/confirmation`]}>
        <Routes>
          <Route path="/bookings/:id/confirmation" element={<BookingConfirmationPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText(/Your tickets are booked!/i)).toBeInTheDocument();
    expect(screen.getByText('BK-AAAAAAAA')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /View My Bookings/i })).toBeInTheDocument();
  });

  it('renders BookingDetailsPage and opens confirmation modal before cancelling', async () => {
    const user = userEvent.setup();
    const booking = makeBooking();
    vi.mocked(bookingsApi.getById).mockResolvedValueOnce(booking);
    vi.mocked(bookingsApi.cancelBooking).mockResolvedValueOnce(
      makeBooking({ status: 'CANCELLED' }),
    );

    render(
      <AuthContext.Provider value={makeAuthContext('USER')}>
        <MemoryRouter initialEntries={[`/bookings/${booking.id}`]}>
          <Routes>
            <Route path="/bookings/:id" element={<BookingDetailsPage />} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    expect(await screen.findByText('Midnight Synthwave Live')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Cancel Booking/i }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Confirm Cancellation/i }));
    await waitFor(() => {
      expect(bookingsApi.cancelBooking).toHaveBeenCalledWith(booking.id);
    });
    expect(await screen.findByText(/already been cancelled/i)).toBeInTheDocument();
  });

  it('blocks regular USER from accessing AdminRoute and redirects to /events', async () => {
    render(
      <AuthContext.Provider value={makeAuthContext('USER')}>
        <MemoryRouter initialEntries={['/admin']}>
          <Routes>
            <Route element={<AdminRoute />}>
              <Route path="/admin" element={<h1>Secret Admin Console</h1>} />
            </Route>
            <Route path="/events" element={<h1>Customer Events Redirect</h1>} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    expect(
      await screen.findByRole('heading', { name: /Customer Events Redirect/i }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Secret Admin Console/i)).not.toBeInTheDocument();
  });

  it('allows ADMIN user into AdminRoute', async () => {
    render(
      <AuthContext.Provider value={makeAuthContext('ADMIN')}>
        <MemoryRouter initialEntries={['/admin']}>
          <Routes>
            <Route element={<AdminRoute />}>
              <Route path="/admin" element={<h1>Secret Admin Console</h1>} />
            </Route>
            <Route path="/events" element={<h1>Customer Events Redirect</h1>} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    expect(
      await screen.findByRole('heading', { name: /Secret Admin Console/i }),
    ).toBeInTheDocument();
  });
});
