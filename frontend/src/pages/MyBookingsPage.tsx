import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EventArtwork } from '../components/events/EventArtwork';
import { Alert } from '../components/ui/Alert';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/FeedbackStates';
import { Modal } from '../components/ui/Modal';
import { BookingCardSkeletonList } from '../components/ui/Skeletons';
import { useToast } from '../hooks/useToast';
import { extractApiErrorMessage } from '../services/apiClient';
import { bookingsApi } from '../services/bookingsApi';
import type { BookingItem, BookingStatus } from '../types/api';
import {
  formatBookingReference,
  formatCurrency,
  formatEventDateTime,
  isEventStarted,
} from '../utils/formatters';

type StatusTab = 'ALL' | BookingStatus;

export function MyBookingsPage() {
  const { showToast } = useToast();
  const [statusTab, setStatusTab] = useState<StatusTab>('ALL');
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<BookingItem | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const loadBookings = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await bookingsApi.getMyBookings(
        statusTab === 'ALL' ? undefined : statusTab,
      );
      setBookings(data);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to load your bookings.'));
    } finally {
      setIsLoading(false);
    }
  }, [statusTab]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setIsCancelling(true);
    setError(null);
    setSuccessMessage(null);
    try {
      await bookingsApi.cancelBooking(cancelTarget.id);
      const msg = `Booking ${formatBookingReference(cancelTarget.id)} cancelled and ${cancelTarget.tickets} seat(s) restored.`;
      setSuccessMessage(msg);
      showToast({ variant: 'success', message: msg });
      setCancelTarget(null);
      await loadBookings();
    } catch (err) {
      const msg = extractApiErrorMessage(err, 'Unable to cancel booking.');
      setError(msg);
      showToast({ variant: 'error', message: msg });
      setCancelTarget(null);
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg lg:px-gutter-xl py-gutter-xl flex flex-col gap-gutter-lg">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">My Bookings</h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            View your ticket history, locked booking prices, and cancel eligible upcoming bookings.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Filter bookings by status"
          className="inline-flex items-center p-1 rounded bg-light-surface-container-low border border-light-outline-variant"
        >
          {(['ALL', 'CONFIRMED', 'CANCELLED'] as StatusTab[]).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={statusTab === tab}
              onClick={() => setStatusTab(tab)}
              className={`px-3.5 py-1.5 rounded font-label text-label-md transition-colors ${
                statusTab === tab
                  ? 'bg-light-primary text-light-on-primary'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              {tab === 'ALL' ? 'All' : tab === 'CONFIRMED' ? 'Confirmed' : 'Cancelled'}
            </button>
          ))}
        </div>
      </div>

      {successMessage && <Alert variant="success">{successMessage}</Alert>}
      {error && <Alert variant="error">{error}</Alert>}

      {isLoading ? (
        <BookingCardSkeletonList count={3} />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon="confirmation_number"
          title="No bookings yet"
          description={
            statusTab === 'ALL'
              ? 'You have not booked any event tickets yet. Explore upcoming events to reserve your seats.'
              : `You have no ${statusTab.toLowerCase()} bookings.`
          }
          action={
            <Link
              to="/events"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md"
            >
              Browse Events
            </Link>
          }
        />
      ) : (
        <div className="flex flex-col gap-gutter-md">
          {bookings.map((booking) => {
            const eventStarted = isEventStarted(booking.event.dateTime);
            const isCancelled = booking.status === 'CANCELLED';
            const canCancel = booking.status === 'CONFIRMED' && !eventStarted;

            return (
              <article
                key={booking.id}
                className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-card flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md"
              >
                <div className="flex flex-col sm:flex-row gap-gutter-md min-w-0 flex-1">
                  <div className="w-full sm:w-28 h-28 rounded overflow-hidden shrink-0">
                    <EventArtwork category={booking.event.category} title={booking.event.name} />
                  </div>

                  <div className="flex flex-col gap-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={booking.status === 'CONFIRMED' ? 'success' : 'error'}>
                        {booking.status === 'CONFIRMED' ? 'Confirmed' : 'Cancelled'}
                      </Badge>
                      <Badge variant="code">{formatBookingReference(booking.id)}</Badge>
                      <Badge variant="code">{booking.event.eventCode}</Badge>
                      {booking.event.isDeleted && (
                        <Badge variant="neutral">Archived Event</Badge>
                      )}
                    </div>

                    <h2 className="font-title text-title-lg text-light-on-surface">
                      {booking.event.name}
                    </h2>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-body text-body-sm text-light-on-surface-variant">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <span
                          className="material-symbols-outlined text-[16px] text-light-secondary"
                          aria-hidden="true"
                        >
                          calendar_today
                        </span>
                        {formatEventDateTime(booking.event.dateTime)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span
                          className="material-symbols-outlined text-[16px] text-light-secondary"
                          aria-hidden="true"
                        >
                          location_on
                        </span>
                        {booking.event.venue}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <span
                          className="material-symbols-outlined text-[16px] text-light-secondary"
                          aria-hidden="true"
                        >
                          confirmation_number
                        </span>
                        {booking.tickets} ticket{booking.tickets === 1 ? '' : 's'} @{' '}
                        {formatCurrency(booking.ticketPriceAtBooking)}
                      </span>
                    </div>

                    <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                      Booked on: {formatEventDateTime(booking.bookingDateTime)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center justify-between lg:justify-end gap-gutter-md pt-3 lg:pt-0 border-t lg:border-t-0 border-light-outline-variant/60 shrink-0">
                  <div className="text-left lg:text-right">
                    <p className="font-label text-label-sm text-light-on-surface-variant">Total</p>
                    <p className="font-headline text-headline-sm text-light-primary tabular-nums">
                      {formatCurrency(booking.totalPrice)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      to={`/bookings/${booking.id}`}
                      className="px-3.5 py-2 rounded border border-light-outline-variant text-light-on-surface font-label text-label-md hover:bg-light-surface-container-low"
                    >
                      View Details
                    </Link>

                    {canCancel ? (
                      <button
                        type="button"
                        onClick={() => setCancelTarget(booking)}
                        className="px-3.5 py-2 rounded border border-light-error text-light-error font-label text-label-md hover:bg-light-error-container transition-colors"
                      >
                        Cancel
                      </button>
                    ) : isCancelled ? (
                      <span className="px-3 py-2 rounded bg-light-surface-container text-light-on-surface-variant font-label text-label-sm">
                        Already Cancelled
                      </span>
                    ) : eventStarted ? (
                      <span className="px-3 py-2 rounded bg-light-surface-container text-light-on-surface-variant font-label text-label-sm">
                        Cancellation Closed
                      </span>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Cancel Booking Confirmation Modal */}
      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => !isCancelling && setCancelTarget(null)}
        title="Cancel Booking Confirmation"
      >
        {cancelTarget && (
          <div className="flex flex-col gap-gutter-md">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-light-error-container text-light-error flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  cancel
                </span>
              </div>
              <div>
                <h2 className="font-headline text-headline-sm text-light-on-surface">
                  Cancel booking {formatBookingReference(cancelTarget.id)}?
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant mt-1">
                  This will cancel your {cancelTarget.tickets} ticket(s) for{' '}
                  <strong className="text-light-on-surface">{cancelTarget.event.name}</strong> and
                  return them to available inventory. Cancelled bookings cannot be undone.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-gutter-sm pt-2">
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => setCancelTarget(null)}
                className="px-4 py-2 rounded border border-light-outline-variant text-light-on-surface font-label text-label-md hover:bg-light-surface-container-low"
              >
                Keep Booking
              </button>
              <button
                type="button"
                disabled={isCancelling}
                onClick={handleConfirmCancel}
                className="px-4 py-2 rounded bg-light-error text-light-on-error font-label text-label-md hover:opacity-95 disabled:opacity-60"
              >
                {isCancelling ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
