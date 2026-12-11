import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { EventArtwork } from '../components/events/EventArtwork';
import { Alert } from '../components/ui/Alert';
import { Badge } from '../components/ui/Badge';
import { LoadingSpinner } from '../components/ui/FeedbackStates';
import { useToast } from '../hooks/useToast';
import { extractApiErrorMessage } from '../services/apiClient';
import { bookingsApi } from '../services/bookingsApi';
import { eventsApi } from '../services/eventsApi';
import type { EventItem } from '../types/api';
import {
  calculateSubtotal,
  formatCurrency,
  formatEventDate,
  formatEventDateTime,
  formatEventTime,
  isEventLowCapacity,
  isEventSoldOut,
  isEventStarted,
} from '../utils/formatters';

export function EventDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tickets, setTickets] = useState(1);
  const [qtyHint, setQtyHint] = useState<string | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [isBooking, setIsBooking] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!id) return;
      setIsLoading(true);
      setLoadError(null);
      try {
        const data = await eventsApi.getById(id);
        if (active) {
          setEvent(data);
          setTickets(1);
          setQtyHint(null);
        }
      } catch (err) {
        if (active) {
          setLoadError(extractApiErrorMessage(err, 'Could not load event details.'));
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [id]);

  if (isLoading) {
    return <LoadingSpinner label="Loading event details..." />;
  }

  if (loadError || !event) {
    return (
      <div className="max-w-3xl mx-auto px-gutter-md py-section flex flex-col gap-gutter-md">
        <Alert variant="error">{loadError ?? 'Event not found.'}</Alert>
        <Link to="/events" className="font-label text-label-lg text-accent hover:underline">
          ← Back to Upcoming Events
        </Link>
      </div>
    );
  }

  const started = isEventStarted(event.dateTime);
  const soldOut = isEventSoldOut(event.seatsAvailable);
  const lowSeats = isEventLowCapacity(event.seatsAvailable);
  const bookingDisabled = started || soldOut || isBooking;
  const maxSelectable = Math.max(1, event.seatsAvailable);
  const subtotal = calculateSubtotal(event.ticketPrice, tickets);

  const handleQuantityChange = (raw: string) => {
    const parsed = parseInt(raw, 10);
    if (Number.isNaN(parsed)) return;
    if (parsed < 1) {
      setTickets(1);
      setQtyHint('Minimum ticket quantity is 1.');
      return;
    }
    if (parsed > event.seatsAvailable) {
      setTickets(maxSelectable);
      setQtyHint(`Only ${event.seatsAvailable} seat(s) are currently available.`);
      return;
    }
    setQtyHint(null);
    setTickets(parsed);
  };

  const handleBook = async () => {
    if (bookingDisabled) return;
    setBookingError(null);
    setIsBooking(true);
    try {
      const booking = await bookingsApi.bookEvent(event.id, tickets);
      showToast({
        variant: 'success',
        message: `Booked ${booking.tickets} ticket(s) for ${event.name}!`,
      });
      navigate(`/bookings/${booking.id}/confirmation`, { state: { booking } });
    } catch (err) {
      const msg = extractApiErrorMessage(err, 'Unable to complete booking.');
      setBookingError(msg);
      showToast({ variant: 'error', message: msg });
      try {
        const refreshed = await eventsApi.getById(event.id);
        setEvent(refreshed);
        if (tickets > refreshed.seatsAvailable && refreshed.seatsAvailable > 0) {
          setTickets(refreshed.seatsAvailable);
        }
      } catch {
        // Primary booking error is already displayed
      }
    } finally {
      setIsBooking(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg lg:px-gutter-xl py-gutter-lg flex flex-col gap-gutter-lg">
      <Link
        to="/events"
        className="inline-flex w-fit items-center gap-1.5 font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface"
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          arrow_back
        </span>
        <span>Back to Events</span>
      </Link>

      {/* Banner */}
      <div className="relative h-56 sm:h-72 rounded-lg overflow-hidden">
        <EventArtwork category={event.category} title={event.name} />
        <div className="absolute inset-0 p-gutter-xl flex flex-col justify-between text-white">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-white/95 text-light-primary font-label text-label-md">
              {event.category}
            </span>
            <span className="px-3 py-1 rounded-full bg-black/40 text-white font-mono text-mono-md">
              {event.eventCode}
            </span>
            {started ? (
              <Badge variant="neutral">Event Started</Badge>
            ) : soldOut ? (
              <Badge variant="error">SOLD OUT</Badge>
            ) : lowSeats ? (
              <Badge variant="warning">Limited Availability</Badge>
            ) : (
              <Badge variant="success">Available</Badge>
            )}
          </div>

          <h1 className="font-headline text-display-lg-mobile sm:text-headline-lg text-white text-balance max-w-3xl">
            {event.name}
          </h1>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-card">
            <div className="flex items-start gap-3">
              <span className="material-symbols-outlined text-light-secondary text-[22px]" aria-hidden="true">
                calendar_today
              </span>
              <div>
                <p className="font-label text-label-md text-light-on-surface-variant">Event Date</p>
                <p className="font-title text-title-sm text-light-on-surface tabular-nums">
                  {formatEventDate(event.dateTime)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="material-symbols-outlined text-light-secondary text-[22px]" aria-hidden="true">
                schedule
              </span>
              <div>
                <p className="font-label text-label-md text-light-on-surface-variant">Start Time</p>
                <p className="font-title text-title-sm text-light-on-surface tabular-nums">
                  {formatEventTime(event.dateTime)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="material-symbols-outlined text-light-secondary text-[22px]" aria-hidden="true">
                location_on
              </span>
              <div>
                <p className="font-label text-label-md text-light-on-surface-variant">Venue</p>
                <p className="font-title text-title-sm text-light-on-surface">{event.venue}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="material-symbols-outlined text-light-secondary text-[22px]" aria-hidden="true">
                event_seat
              </span>
              <div>
                <p className="font-label text-label-md text-light-on-surface-variant">Available Seats</p>
                <p className="font-title text-title-sm text-light-on-surface tabular-nums">
                  {event.seatsAvailable} seat{event.seatsAvailable === 1 ? '' : 's'} remaining
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 sm:col-span-2 pt-2 border-t border-light-outline-variant/60">
              <span className="material-symbols-outlined text-light-secondary text-[22px]" aria-hidden="true">
                payments
              </span>
              <div>
                <p className="font-label text-label-md text-light-on-surface-variant">Ticket Price</p>
                <p className="font-title text-title-sm text-light-on-surface tabular-nums">
                  {formatCurrency(event.ticketPrice)} per ticket
                </p>
              </div>
            </div>
          </div>

          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-card flex flex-col gap-2">
            <h2 className="font-headline text-headline-sm text-light-on-surface">
              Booking &amp; Cancellation Policy
            </h2>
            <ul className="list-disc pl-5 font-body text-body-md text-light-on-surface-variant flex flex-col gap-1">
              <li>Ticket price is locked at checkout and recorded permanently on your booking.</li>
              <li>Seats are reserved atomically — concurrent requests will never oversell inventory.</li>
              <li>
                Bookings can be cancelled anytime before{' '}
                <span className="font-label text-light-on-surface">
                  {formatEventDateTime(event.dateTime)}
                </span>{' '}
                to return your seats to availability.
              </li>
            </ul>
          </section>
        </div>

        {/* Ticket Booking Box */}
        <aside className="lg:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-card flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between pb-gutter-md border-b border-light-outline-variant">
            <span className="font-title text-title-lg text-light-on-surface">Select Tickets</span>
            <span className="font-headline text-headline-md text-light-primary tabular-nums">
              {formatCurrency(event.ticketPrice)}
            </span>
          </div>

          {started && (
            <Alert variant="warning" title="Event Has Already Started">
              Booking is closed because this event&apos;s start time has already passed.
            </Alert>
          )}

          {!started && soldOut && (
            <Alert variant="error" title="Tickets Sold Out">
              All seats for this event have been booked.
            </Alert>
          )}

          {bookingError && <Alert variant="error">{bookingError}</Alert>}

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-gutter-md">
              <div>
                <label
                  htmlFor="ticket-qty-input"
                  className="font-label text-label-lg text-light-on-surface block"
                >
                  Number of Tickets
                </label>
                <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                  {soldOut ? '0 available' : `Up to ${event.seatsAvailable} available`}
                </p>
              </div>

              <div className="inline-flex items-center border border-light-outline-variant rounded">
                <button
                  type="button"
                  aria-label="Decrease ticket quantity"
                  disabled={bookingDisabled || tickets <= 1}
                  onClick={() => {
                    setQtyHint(null);
                    setTickets((q) => Math.max(1, q - 1));
                  }}
                  className="w-10 h-10 flex items-center justify-center text-light-on-surface hover:bg-light-surface-container-low disabled:opacity-40"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    remove
                  </span>
                </button>
                <input
                  id="ticket-qty-input"
                  type="number"
                  min={1}
                  max={maxSelectable}
                  step={1}
                  disabled={bookingDisabled}
                  value={tickets}
                  onChange={(e) => handleQuantityChange(e.target.value)}
                  className="w-14 text-center border-0 focus:ring-0 font-title text-title-md text-light-on-surface tabular-nums bg-transparent"
                />
                <button
                  type="button"
                  aria-label="Increase ticket quantity"
                  disabled={bookingDisabled || tickets >= maxSelectable}
                  onClick={() => {
                    setQtyHint(null);
                    setTickets((q) => Math.min(maxSelectable, q + 1));
                  }}
                  className="w-10 h-10 flex items-center justify-center text-light-on-surface hover:bg-light-surface-container-low disabled:opacity-40"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    add
                  </span>
                </button>
              </div>
            </div>
            {qtyHint && <p className="font-body text-body-sm text-warning">{qtyHint}</p>}
          </div>

          <div className="rounded bg-light-surface-container-low p-gutter-md flex flex-col gap-2">
            <div className="flex items-center justify-between font-body text-body-md text-light-on-surface-variant tabular-nums">
              <span>
                {tickets} × {formatCurrency(event.ticketPrice)}
              </span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            <div className="pt-2 border-t border-light-outline-variant flex items-center justify-between">
              <span className="font-title text-title-md text-light-on-surface">Total Price</span>
              <span
                data-testid="booking-total-price"
                className="font-headline text-headline-md text-light-primary tabular-nums"
              >
                {formatCurrency(subtotal)}
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={bookingDisabled}
            onClick={handleBook}
            className="w-full py-3 px-4 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:bg-light-surface-container-high disabled:text-light-on-surface-variant disabled:cursor-not-allowed transition-colors"
          >
            {started
              ? 'Event Already Started'
              : soldOut
                ? 'Sold Out'
                : isBooking
                  ? 'Confirming Reservation...'
                  : `Book ${tickets} Ticket${tickets === 1 ? '' : 's'}`}
          </button>
        </aside>
      </div>
    </div>
  );
}
