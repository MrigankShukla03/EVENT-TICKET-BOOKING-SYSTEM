import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AddSeatsPage } from '../pages/admin/AddSeatsPage';
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage';
import { CreateEventPage } from '../pages/admin/CreateEventPage';
import { EditEventPage } from '../pages/admin/EditEventPage';
import { ManageEventsPage } from '../pages/admin/ManageEventsPage';
import { adminApi } from '../services/adminApi';
import { eventsApi } from '../services/eventsApi';
import type { EventItem } from '../types/api';

vi.mock('../services/adminApi', () => ({
  adminApi: {
    getDashboard: vi.fn(),
  },
}));

vi.mock('../services/eventsApi', () => ({
  eventsApi: {
    list: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    addSeats: vi.fn(),
  },
}));

function makeEvent(overrides?: Partial<EventItem>): EventItem {
  return {
    id: 'evt-admin-1',
    eventCode: 'EVT-5001',
    name: 'Craftsmanship Summit India',
    venue: 'BIEC, Bengaluru',
    category: 'Conference',
    dateTime: '2027-06-15T13:30:00.000Z',
    ticketPrice: '2500.00',
    seatsAvailable: 40,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

describe('Admin Console Screens (Dashboard, Manage, Create, Edit, Add Seats)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders AdminDashboardPage with live total, upcoming, seats, and bookings overview stats', async () => {
    vi.mocked(adminApi.getDashboard).mockResolvedValueOnce({
      stats: {
        totalEvents: 8,
        totalUpcomingEvents: 7,
        soldOutUpcomingEvents: 1,
        totalSeatsAvailable: 567,
        totalConfirmedBookings: 12,
        totalCancelledBookings: 2,
        totalTicketsSold: 28,
        grossConfirmedRevenue: '42500.00',
      },
      lowCapacityEvents: [makeEvent({ seatsAvailable: 5 })],
      recentBookings: [],
    });

    render(
      <MemoryRouter>
        <AdminDashboardPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Total Events')).toBeInTheDocument();
    expect(screen.getByText('8')).toBeInTheDocument();
    expect(screen.getByText(/1 sold out/i)).toBeInTheDocument();
    expect(screen.getByText(/2 cancelled/i)).toBeInTheDocument();
    expect(screen.getByText(/₹\s?42,500\.00/)).toBeInTheDocument();
  });

  it('lists events on ManageEventsPage with View, Edit, Add Seats, Delete actions and handles delete confirmation', async () => {
    const user = userEvent.setup();
    const evt = makeEvent();
    vi.mocked(eventsApi.list)
      .mockResolvedValueOnce({
        events: [evt],
        meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
      })
      .mockResolvedValueOnce({
        events: [],
        meta: { page: 1, limit: 100, total: 0, totalPages: 1 },
      });
    vi.mocked(eventsApi.remove).mockResolvedValueOnce({
      deletedEventId: evt.id,
      message: 'Event deleted successfully',
    });

    render(
      <MemoryRouter>
        <ManageEventsPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Craftsmanship Summit India')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^View$/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^Edit$/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Add Seats/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Delete$/i }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Delete Event/i }));

    await waitFor(() => {
      expect(eventsApi.remove).toHaveBeenCalledWith(evt.id);
    });
    expect(await screen.findByText('Event deleted successfully')).toBeInTheDocument();
  });

  it('creates an event with separate Date and Time inputs via CreateEventPage', async () => {
    const user = userEvent.setup();
    vi.mocked(eventsApi.create).mockResolvedValueOnce(makeEvent({ eventCode: 'EVT-9090' }));

    render(
      <MemoryRouter initialEntries={['/admin/events/new']}>
        <Routes>
          <Route path="/admin/events/new" element={<CreateEventPage />} />
          <Route path="/admin/events" element={<h1>Manage Events After Create</h1>} />
        </Routes>
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText(/Event Code/i), 'evt-9090');
    await user.type(screen.getByLabelText(/Event Name/i), 'New StagePass Concert');
    await user.type(screen.getByLabelText(/Venue/i), 'NCPA Mumbai');
    await user.type(screen.getByLabelText(/Event Date/i), '2027-07-20');
    await user.clear(screen.getByLabelText(/Event Time/i));
    await user.type(screen.getByLabelText(/Event Time/i), '19:30');
    await user.type(screen.getByLabelText(/Ticket Price/i), '1499.00');
    await user.click(screen.getByRole('button', { name: /Create Event/i }));

    await waitFor(() => {
      expect(eventsApi.create).toHaveBeenCalledWith(
        expect.objectContaining({
          eventCode: 'EVT-9090',
          name: 'New StagePass Concert',
          venue: 'NCPA Mumbai',
          ticketPrice: '1499.00',
        }),
      );
    });
    expect(
      await screen.findByRole('heading', { name: /Manage Events After Create/i }),
    ).toBeInTheDocument();
  });

  it('prefills existing event details on EditEventPage and saves updates', async () => {
    const user = userEvent.setup();
    const evt = makeEvent();
    vi.mocked(eventsApi.getById).mockResolvedValueOnce(evt);
    vi.mocked(eventsApi.update).mockResolvedValueOnce({ ...evt, name: 'Updated Summit' });

    render(
      <MemoryRouter initialEntries={[`/admin/events/${evt.id}/edit`]}>
        <Routes>
          <Route path="/admin/events/:id/edit" element={<EditEventPage />} />
          <Route path="/admin/events" element={<h1>Manage Events After Edit</h1>} />
        </Routes>
      </MemoryRouter>,
    );

    const nameInput = await screen.findByLabelText(/Event Name/i);
    expect(nameInput).toHaveValue('Craftsmanship Summit India');

    await user.clear(nameInput);
    await user.type(nameInput, 'Updated Summit');
    await user.click(screen.getByRole('button', { name: /Save Changes/i }));

    await waitFor(() => {
      expect(eventsApi.update).toHaveBeenCalledWith(
        evt.id,
        expect.objectContaining({ name: 'Updated Summit' }),
      );
    });
    expect(
      await screen.findByRole('heading', { name: /Manage Events After Edit/i }),
    ).toBeInTheDocument();
  });

  it('previews projected seats via quick-add button and calls addSeats API on AddSeatsPage', async () => {
    const user = userEvent.setup();
    const evt = makeEvent({ seatsAvailable: 40 });
    vi.mocked(eventsApi.getById).mockResolvedValueOnce(evt);
    vi.mocked(eventsApi.addSeats).mockResolvedValueOnce({ ...evt, seatsAvailable: 90 });

    render(
      <MemoryRouter initialEntries={[`/admin/events/${evt.id}/add-seats`]}>
        <Routes>
          <Route path="/admin/events/:id/add-seats" element={<AddSeatsPage />} />
          <Route path="/admin/events" element={<h1>Manage Events After Add Seats</h1>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Craftsmanship Summit India')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '+50' }));
    expect(screen.getByText('90')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Add Seats/i }));
    await waitFor(() => {
      expect(eventsApi.addSeats).toHaveBeenCalledWith(evt.id, 50);
    });
    expect(
      await screen.findByRole('heading', { name: /Manage Events After Add Seats/i }),
    ).toBeInTheDocument();
  });
});
