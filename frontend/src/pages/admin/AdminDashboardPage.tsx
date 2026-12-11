import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert } from '../../components/ui/Alert';
import { Badge } from '../../components/ui/Badge';
import { EmptyState, LoadingSpinner } from '../../components/ui/FeedbackStates';
import { APP_LOCALE_CONFIG } from '../../config/locale';
import { adminApi } from '../../services/adminApi';
import { extractApiErrorMessage } from '../../services/apiClient';
import type { AdminDashboardData } from '../../types/api';
import {
  formatBookingReference,
  formatCurrency,
  formatEventDateTime,
} from '../../utils/formatters';

export function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setIsLoading(true);
      setError(null);
      try {
        const result = await adminApi.getDashboard();
        if (active) setData(result);
      } catch (err) {
        if (active) setError(extractApiErrorMessage(err, 'Failed to load admin dashboard metrics.'));
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  if (isLoading) return <LoadingSpinner label="Loading live operations metrics..." />;

  if (error || !data) {
    return <Alert variant="error">{error ?? 'Dashboard data unavailable.'}</Alert>;
  }

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* KPI Summary Cards (100% live PostgreSQL aggregates) */}
      <section
        aria-label="Key Performance Metrics"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-lg"
      >
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-card flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="font-title text-title-sm text-light-on-surface-variant">
              Total Events
            </span>
            <span className="material-symbols-outlined text-light-primary text-[20px]" aria-hidden="true">
              calendar_month
            </span>
          </div>
          <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
            {data.stats.totalEvents}
          </p>
          <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
            {data.stats.totalUpcomingEvents} upcoming in catalog
          </p>
        </article>

        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-card flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="font-title text-title-sm text-light-on-surface-variant">
              Upcoming Events
            </span>
            <span className="material-symbols-outlined text-light-secondary text-[20px]" aria-hidden="true">
              upcoming
            </span>
          </div>
          <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
            {data.stats.totalUpcomingEvents}
          </p>
          <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
            {data.stats.soldOutUpcomingEvents} sold out
          </p>
        </article>

        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-card flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="font-title text-title-sm text-light-on-surface-variant">
              Total Available Seats
            </span>
            <span className="material-symbols-outlined text-accent text-[20px]" aria-hidden="true">
              event_seat
            </span>
          </div>
          <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
            {data.stats.totalSeatsAvailable.toLocaleString(APP_LOCALE_CONFIG.locale)}
          </p>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Remaining across upcoming events
          </p>
        </article>

        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-card flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="font-title text-title-sm text-light-on-surface-variant">
              Bookings Overview
            </span>
            <span className="material-symbols-outlined text-success text-[20px]" aria-hidden="true">
              confirmation_number
            </span>
          </div>
          <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
            {data.stats.totalConfirmedBookings}
          </p>
          <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
            {data.stats.totalCancelledBookings} cancelled · {data.stats.totalTicketsSold} tickets ·{' '}
            {formatCurrency(data.stats.grossConfirmedRevenue)}
          </p>
        </article>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-gutter-lg items-start">
        {/* Recent Bookings / Bookings Overview */}
        <section
          id="bookings-overview"
          className="xl:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden shadow-card"
        >
          <div className="p-gutter-lg border-b border-light-outline-variant flex items-center justify-between">
            <h2 className="font-title text-title-lg text-light-on-surface">
              Bookings Overview (Recent Activity)
            </h2>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Live database feed
            </span>
          </div>

          {data.recentBookings.length === 0 ? (
            <div className="p-gutter-lg">
              <EmptyState
                icon="receipt_long"
                title="No bookings recorded yet"
                description="Customer bookings will appear here in real time as tickets are reserved."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                  <tr>
                    <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                      Ref
                    </th>
                    <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                      Customer
                    </th>
                    <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                      Event
                    </th>
                    <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                      Qty
                    </th>
                    <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                      Total
                    </th>
                    <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant/60 font-body text-body-sm">
                  {data.recentBookings.map((booking) => (
                    <tr key={booking.id} className="hover:bg-light-surface-container-low/50">
                      <td className="px-4 py-3 font-mono text-mono-sm text-light-primary">
                        <Link to={`/bookings/${booking.id}`} className="hover:underline">
                          {formatBookingReference(booking.id)}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-light-on-surface">{booking.user.name}</td>
                      <td className="px-4 py-3 text-light-on-surface max-w-[180px] truncate">
                        {booking.event.name}
                      </td>
                      <td className="px-4 py-3 tabular-nums">{booking.tickets}</td>
                      <td className="px-4 py-3 font-mono text-mono-sm tabular-nums">
                        {formatCurrency(booking.totalPrice)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={booking.status === 'CONFIRMED' ? 'success' : 'error'}>
                          {booking.status === 'CONFIRMED' ? 'Confirmed' : 'Cancelled'}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Low-Capacity Alerts */}
        <section className="xl:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden shadow-card">
          <div className="p-gutter-lg border-b border-light-outline-variant flex items-center justify-between">
            <h2 className="font-title text-title-lg text-light-on-surface">Low-Capacity Alerts</h2>
            <Link to="/admin/events" className="font-label text-label-md text-accent hover:underline">
              Manage all
            </Link>
          </div>

          {data.lowCapacityEvents.length === 0 ? (
            <div className="p-gutter-lg font-body text-body-md text-light-on-surface-variant">
              All upcoming events currently have more than 20 seats available.
            </div>
          ) : (
            <ul className="divide-y divide-light-outline-variant/60">
              {data.lowCapacityEvents.map((event) => (
                <li
                  key={event.id}
                  className="p-gutter-md flex items-center justify-between gap-gutter-md"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <Badge variant="code">{event.eventCode}</Badge>
                      <Badge variant={event.seatsAvailable === 0 ? 'error' : 'warning'}>
                        {event.seatsAvailable === 0
                          ? 'SOLD OUT'
                          : `${event.seatsAvailable} left`}
                      </Badge>
                    </div>
                    <p className="font-title text-title-sm text-light-on-surface truncate">
                      {event.name}
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                      {formatEventDateTime(event.dateTime)}
                    </p>
                  </div>

                  <Link
                    to={`/admin/events/${event.id}/add-seats`}
                    className="shrink-0 px-3 py-1.5 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-label-md hover:opacity-90"
                  >
                    + Add Seats
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
