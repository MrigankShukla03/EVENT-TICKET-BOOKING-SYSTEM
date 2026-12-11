import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Alert } from '../components/ui/Alert';
import { Badge } from '../components/ui/Badge';
import { LoadingSpinner } from '../components/ui/FeedbackStates';
import { useAuth } from '../hooks/useAuth';
import { extractApiErrorMessage } from '../services/apiClient';
import { bookingsApi } from '../services/bookingsApi';
import type { BookingItem } from '../types/api';
import {
  formatBookingReference,
  formatCurrency,
  formatEventDateTime,
  isEventStarted,
} from '../utils/formatters';

export function BookingDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();

  const [booking, setBooking] = useState<BookingItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!id) return;
      setIsLoading(true);
      setError(null);
      try {
        const data = await bookingsApi.getById(id);
        if (active) setBooking(data);
      } catch (err) {
        if (active) setError(extractApiErrorMessage(err, 'Could not load booking details.'));
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [id]);

  if (isLoading) return <LoadingSpinner label="Loading booking receipt..." />;

  if (error || !booking) {
    return (
      <div className="max-w-3xl mx-auto px-gutter-md py-section flex flex-col gap-gutter-md">
        <Alert variant="error">{error ?? 'Booking not found.'}</Alert>
        <Link to="/bookings" className="font-label text-label-lg text-accent hover:underline">
          ← Back to My Bookings
        </Link>
      </div>
    );
  }

  const isOwner = user?.id === booking.userId;
  const eventStarted = isEventStarted(booking.event.dateTime);
  const canCancel = isOwner && booking.status === 'CONFIRMED' && !eventStarted;

  const handleCancel = async () => {
    setActionError(null);
    setIsCancelling(true);
    try {
      const updated = await bookingsApi.cancelBooking(booking.id);
      setBooking(updated);
    } catch (err) {
      setActionError(extractApiErrorMessage(err, 'Unable to cancel this booking.'));
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-gutter-md py-gutter-xl flex flex-col gap-gutter-lg">
      <Link
        to="/bookings"
        className="inline-flex w-fit items-center gap-1.5 font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface"
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          arrow_back
        </span>
        <span>Back to My Bookings</span>
      </Link>

      {actionError && <Alert variant="error">{actionError}</Alert>}

      <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg overflow-hidden shadow-card">
        <div className="bg-light-primary text-light-on-primary p-gutter-lg flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-mono-sm text-light-on-primary-container">
              {formatBookingReference(booking.id)}
            </p>
            <h1 className="font-headline text-headline-md text-white mt-0.5">
              {booking.event.name}
            </h1>
          </div>
          <Badge variant={booking.status === 'CONFIRMED' ? 'success' : 'error'}>
            {booking.status === 'CONFIRMED' ? 'Confirmed' : 'Cancelled'}
          </Badge>
        </div>

        <div className="p-gutter-lg flex flex-col gap-gutter-lg">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div>
              <p className="font-label text-label-sm text-light-on-surface-variant">Event Code</p>
              <p className="font-mono text-mono-md text-light-on-surface">{booking.event.eventCode}</p>
            </div>
            <div>
              <p className="font-label text-label-sm text-light-on-surface-variant">Category</p>
              <p className="font-title text-title-sm text-light-on-surface">{booking.event.category}</p>
            </div>
            <div>
              <p className="font-label text-label-sm text-light-on-surface-variant">Event Date &amp; Time</p>
              <p className="font-title text-title-sm text-light-on-surface tabular-nums">
                {formatEventDateTime(booking.event.dateTime)}
              </p>
            </div>
            <div>
              <p className="font-label text-label-sm text-light-on-surface-variant">Venue</p>
              <p className="font-title text-title-sm text-light-on-surface">{booking.event.venue}</p>
            </div>
            <div>
              <p className="font-label text-label-sm text-light-on-surface-variant">Attendee</p>
              <p className="font-title text-title-sm text-light-on-surface">
                {booking.user.name} ({booking.user.email})
              </p>
            </div>
            <div>
              <p className="font-label text-label-sm text-light-on-surface-variant">Booked On</p>
              <p className="font-body text-body-md text-light-on-surface tabular-nums">
                {formatEventDateTime(booking.bookingDateTime)}
              </p>
            </div>
          </div>

          <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col gap-2">
            <div className="flex items-center justify-between font-body text-body-md text-light-on-surface-variant tabular-nums">
              <span>Number of Tickets</span>
              <span className="font-title text-light-on-surface">{booking.tickets}</span>
            </div>
            <div className="flex items-center justify-between font-body text-body-md text-light-on-surface-variant tabular-nums">
              <span>Unit Ticket Price (Locked at Booking)</span>
              <span className="font-title text-light-on-surface">
                {formatCurrency(booking.ticketPriceAtBooking)}
              </span>
            </div>
            <div className="pt-2 border-t border-light-outline-variant flex items-center justify-between">
              <span className="font-title text-title-md text-light-on-surface">Total Price</span>
              <span className="font-headline text-headline-md text-light-primary tabular-nums">
                {formatCurrency(booking.totalPrice)}
              </span>
            </div>
          </div>

          {booking.status === 'CONFIRMED' && eventStarted && (
            <Alert variant="warning">
              Cancellation window closed because this event has already started.
            </Alert>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            {!booking.event.isDeleted ? (
              <Link
                to={`/events/${booking.event.id}`}
                className="font-label text-label-md text-accent hover:underline"
              >
                View Event Page →
              </Link>
            ) : (
              <span className="font-body text-body-sm text-light-on-surface-variant">
                This event has been removed from active listings; your historical booking is preserved.
              </span>
            )}

            {canCancel && (
              <button
                type="button"
                disabled={isCancelling}
                onClick={handleCancel}
                className="px-4 py-2 rounded bg-light-error text-light-on-error font-label text-label-md hover:opacity-95 disabled:opacity-60"
              >
                {isCancelling ? 'Cancelling...' : 'Cancel Booking'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
