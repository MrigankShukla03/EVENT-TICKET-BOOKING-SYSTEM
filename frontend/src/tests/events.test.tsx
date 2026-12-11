import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EventDetailsPage } from '../pages/EventDetailsPage';
import { EventsDashboardPage } from '../pages/EventsDashboardPage';
import { bookingsApi } from '../services/bookingsApi';
import { eventsApi } from '../services/eventsApi';
import type { EventItem } from '../types/api';

vi.mock('../services/eventsApi', () => ({
  eventsApi: {
    list: vi.fn(),
    search: vi.fn(),
    getById: vi.fn(),
  },
}));

vi.mock('../services/bookingsApi', () => ({
  bookingsApi: {
    bookEvent: vi.fn(),
  },
}));

function makeEvent(overrides?: Partial<EventItem>): EventItem {
  return {
    id: 'evt-1',
    eventCode: 'EVT-1042',
    name: 'Midnight Synthwave Live',
    venue: 'Royal Opera House, Mumbai',
    category: 'Concert',
    dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    ticketPrice: '1499.50',
    seatsAvailable: 12,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

describe('Events Dashboard & Event Details Booking Flows', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists upcoming events with INR formatting, View Details + Book Tickets CTAs, result count, and individual filter chip clearing', async () => {
    const user = userEvent.setup();
    vi.mocked(eventsApi.list)
      .mockResolvedValueOnce({
        events: [makeEvent()],
        meta: { page: 1, limit: 9, total: 1, totalPages: 1 },
      })
      .mockResolvedValueOnce({
        events: [makeEvent()],
        meta: { page: 1, limit: 9, total: 1, totalPages: 1 },
      });
    vi.mocked(eventsApi.search).mockResolvedValueOnce({
      events: [makeEvent({ id: 'evt-2', name: 'Jazz Evening', eventCode: 'EVT-1044' })],
      meta: { page: 1, limit: 9, total: 1, totalPages: 1 },
    });

    render(
      <MemoryRouter initialEntries={['/events']}>
        <EventsDashboardPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Midnight Synthwave Live')).toBeInTheDocument();
    expect(screen.getByText(/₹\s?1,499\.50/)).toBeInTheDocument();
    expect(screen.getByTestId('events-result-count')).toHaveTextContent('Showing 1 upcoming event');
    expect(screen.getByRole('link', { name: /View Details/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Book Tickets/i })).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Event Name/i), 'Jazz');
    await user.click(screen.getByRole('button', { name: /Apply Filters/i }));

    await waitFor(() => {
      expect(eventsApi.search).toHaveBeenCalledWith(expect.objectContaining({ name: 'Jazz' }));
    });
    expect(await screen.findByText('Jazz Evening')).toBeInTheDocument();

    // Clear individual filter chip
    await user.click(screen.getByRole('button', { name: /Remove filter Name: Jazz/i }));
    expect(await screen.findByText('Midnight Synthwave Live')).toBeInTheDocument();
  });

  it('validates invalid min/max price range on client before hitting search API', async () => {
    const user = userEvent.setup();
    vi.mocked(eventsApi.list).mockResolvedValueOnce({
      events: [makeEvent()],
      meta: { page: 1, limit: 9, total: 1, totalPages: 1 },
    });

    render(
      <MemoryRouter initialEntries={['/events']}>
        <EventsDashboardPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Midnight Synthwave Live')).toBeInTheDocument();
    await user.type(screen.getByLabelText(/Min Price/i), '2000');
    await user.type(screen.getByLabelText(/Max Price/i), '500');
    await user.click(screen.getByRole('button', { name: /Apply Filters/i }));

    expect(
      await screen.findByText(/Minimum price cannot be greater than maximum price/i),
    ).toBeInTheDocument();
    expect(eventsApi.search).not.toHaveBeenCalled();
  });

  it('calculates INR subtotal dynamically and completes booking on EventDetailsPage', async () => {
    const user = userEvent.setup();
    const event = makeEvent({ ticketPrice: '199.99', seatsAvailable: 5 });
    vi.mocked(eventsApi.getById).mockResolvedValueOnce(event);
    vi.mocked(bookingsApi.bookEvent).mockResolvedValueOnce({
      id: 'bk-123',
      userId: 'u-1',
      eventId: event.id,
      tickets: 3,
      ticketPriceAtBooking: '199.99',
      totalPrice: '599.97',
      bookingDateTime: new Date().toISOString(),
      status: 'CONFIRMED',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      event: { ...event, isDeleted: false },
      user: { id: 'u-1', name: 'User', email: 'u@example.com', role: 'USER' },
    });

    render(
      <MemoryRouter initialEntries={[`/events/${event.id}`]}>
        <Routes>
          <Route path="/events/:id" element={<EventDetailsPage />} />
          <Route path="/bookings/:id/confirmation" element={<h1>Booking Confirmed Screen</h1>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Midnight Synthwave Live/i }),
    ).toBeInTheDocument();
    expect(screen.getByTestId('booking-total-price')).toHaveTextContent(/₹\s?199\.99/);

    await user.click(screen.getByRole('button', { name: /Increase ticket quantity/i }));
    await user.click(screen.getByRole('button', { name: /Increase ticket quantity/i }));

    expect(screen.getByTestId('booking-total-price')).toHaveTextContent(/₹\s?599\.97/);

    await user.click(screen.getByRole('button', { name: /Book 3 Tickets/i }));

    await waitFor(() => {
      expect(bookingsApi.bookEvent).toHaveBeenCalledWith(event.id, 3);
    });
    expect(
      await screen.findByRole('heading', { name: /Booking Confirmed Screen/i }),
    ).toBeInTheDocument();
  });

  it('disables booking button and shows Sold Out alert when seatsAvailable is 0', async () => {
    const soldOutEvent = makeEvent({ seatsAvailable: 0 });
    vi.mocked(eventsApi.getById).mockResolvedValueOnce(soldOutEvent);

    render(
      <MemoryRouter initialEntries={[`/events/${soldOutEvent.id}`]}>
        <Routes>
          <Route path="/events/:id" element={<EventDetailsPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText(/Tickets Sold Out/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sold Out/i })).toBeDisabled();
  });

  it('disables booking button and shows Already Started alert for past events', async () => {
    const pastEvent = makeEvent({
      dateTime: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
      seatsAvailable: 20,
    });
    vi.mocked(eventsApi.getById).mockResolvedValueOnce(pastEvent);

    render(
      <MemoryRouter initialEntries={[`/events/${pastEvent.id}`]}>
        <Routes>
          <Route path="/events/:id" element={<EventDetailsPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText(/Event Has Already Started/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Event Already Started/i })).toBeDisabled();
  });
});
