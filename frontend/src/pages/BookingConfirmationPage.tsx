import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { Alert } from '../components/ui/Alert';
import { Badge } from '../components/ui/Badge';
import { LoadingSpinner } from '../components/ui/FeedbackStates';
import { extractApiErrorMessage } from '../services/apiClient';
import { bookingsApi } from '../services/bookingsApi';
import type { BookingItem } from '../types/api';
import {
  formatBookingReference,
  formatCurrency,
  formatEventDateTime,
} from '../utils/formatters';

export function BookingConfirmationPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const passedBooking = (location.state as { booking?: BookingItem } | null)?.booking ?? null;

  const [booking, setBooking] = useState<BookingItem | null>(passedBooking);
  const [isLoading, setIsLoading] = useState(!passedBooking);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (passedBooking || !id) return;
    let active = true;
    async function load() {
      setIsLoading(true);
      try {
        const data = await bookingsApi.getById(id!);
        if (active) setBooking(data);
      } catch (err) {
        if (active) setError(extractApiErrorMessage(err, 'Could not load booking confirmation.'));
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [id, passedBooking]);

  if (isLoading) return <LoadingSpinner label="Loading your booking confirmation..." />;

  if (error || !booking) {
    return (
      <div className="max-w-2xl mx-auto px-gutter-md py-section flex flex-col gap-gutter-md">
        <Alert variant="error">{error ?? 'Booking confirmation not found.'}</Alert>
        <Link to="/bookings" className="font-label text-label-lg text-accent hover:underline">
          Go to My Bookings
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-gutter-md py-section">
      <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl shadow-card flex flex-col gap-gutter-lg">
        <div className="text-center flex flex-col items-center gap-3">
          <div className="w-14 h-14 rounded-full bg-success-container text-success flex items-center justify-center">
            <span className="material-symbols-outlined text-[30px]" aria-hidden="true">
              check_circle
            </span>
          </div>
          <Badge variant="success">Confirmed</Badge>
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            Your tickets are booked!
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Booking Reference:{' '}
            <span className="font-mono text-mono-md text-light-primary">
              {formatBookingReference(booking.id)}
            </span>
          </p>
        </div>

        <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-lg flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-light-outline-variant">
            <div>
              <p className="font-title text-title-lg text-light-on-surface">{booking.event.name}</p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {booking.event.venue} · {formatEventDateTime(booking.event.dateTime)}
              </p>
            </div>
            <Badge variant="code">{booking.event.eventCode}</Badge>
          </div>

          <div className="grid grid-cols-2 gap-3 font-body text-body-md">
            <div>
              <p className="font-label text-label-sm text-light-on-surface-variant">Tickets</p>
              <p className="font-title text-title-sm text-light-on-surface tabular-nums">
                {booking.tickets}
              </p>
            </div>
            <div>
              <p className="font-label text-label-sm text-light-on-surface-variant">
                Price per Ticket (Locked)
              </p>
              <p className="font-title text-title-sm text-light-on-surface tabular-nums">
                {formatCurrency(booking.ticketPriceAtBooking)}
              </p>
            </div>
            <div>
              <p className="font-label text-label-sm text-light-on-surface-variant">Booked At</p>
              <p className="font-body text-body-sm text-light-on-surface tabular-nums">
                {formatEventDateTime(booking.bookingDateTime)}
              </p>
            </div>
            <div>
              <p className="font-label text-label-sm text-light-on-surface-variant">Total Paid</p>
              <p className="font-headline text-headline-sm text-light-primary tabular-nums">
                {formatCurrency(booking.totalPrice)}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-gutter-md">
          <Link
            to={`/bookings/${booking.id}`}
            className="w-full sm:w-auto text-center px-5 py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container"
          >
            View Ticket Details
          </Link>
          <Link
            to="/bookings"
            className="w-full sm:w-auto text-center px-5 py-2.5 rounded border border-light-outline-variant text-light-on-surface font-label text-label-lg hover:bg-light-surface-container-low"
          >
            Go to My Bookings
          </Link>
          <Link
            to="/events"
            className="w-full sm:w-auto text-center px-5 py-2.5 rounded font-label text-label-lg text-accent hover:underline"
          >
            Browse More Events
          </Link>
        </div>
      </div>
    </div>
  );
}
