import { Link } from 'react-router-dom';
import type { EventItem } from '../../types/api';
import {
  formatCurrency,
  formatEventDate,
  formatEventTime,
  isEventLowCapacity,
  isEventSoldOut,
  isEventStarted,
} from '../../utils/formatters';
import { Badge } from '../ui/Badge';
import { EventArtwork } from './EventArtwork';

export function EventCard({ event }: { event: EventItem }) {
  const started = isEventStarted(event.dateTime);
  const soldOut = isEventSoldOut(event.seatsAvailable);
  const lowSeats = isEventLowCapacity(event.seatsAvailable);
  const cannotBook = started || soldOut;

  return (
    <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden shadow-card flex flex-col transition-transform duration-state-change hover:-translate-y-0.5">
      <div className="relative h-40">
        <EventArtwork category={event.category} title={event.name} />
        <div className="absolute inset-0 p-gutter-md flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-white/95 text-light-primary font-label text-label-sm shadow-sm">
              {event.category}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-black/45 text-white font-mono text-mono-sm">
              {event.eventCode}
            </span>
          </div>

          <div className="flex items-end justify-end">
            {started ? (
              <Badge variant="neutral">Event Started</Badge>
            ) : soldOut ? (
              <Badge variant="error">SOLD OUT</Badge>
            ) : lowSeats ? (
              <Badge variant="warning">Limited · {event.seatsAvailable} left</Badge>
            ) : (
              <Badge variant="success">Available · {event.seatsAvailable} seats</Badge>
            )}
          </div>
        </div>
      </div>

      <div className="p-gutter-md flex-1 flex flex-col gap-3">
        <h3 className="font-title text-title-lg text-light-on-surface line-clamp-2">
          {event.name}
        </h3>

        <div className="flex flex-col gap-1.5 font-body text-body-sm text-light-on-surface-variant">
          <p className="flex items-center gap-1.5 tabular-nums">
            <span className="material-symbols-outlined text-light-secondary text-[16px]" aria-hidden="true">
              calendar_today
            </span>
            <span>{formatEventDate(event.dateTime)}</span>
          </p>
          <p className="flex items-center gap-1.5 tabular-nums">
            <span className="material-symbols-outlined text-light-secondary text-[16px]" aria-hidden="true">
              schedule
            </span>
            <span>{formatEventTime(event.dateTime)}</span>
          </p>
          <p className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-light-secondary text-[16px]" aria-hidden="true">
              location_on
            </span>
            <span className="truncate">{event.venue}</span>
          </p>
          <p className="flex items-center gap-1.5 tabular-nums">
            <span className="material-symbols-outlined text-light-secondary text-[16px]" aria-hidden="true">
              event_seat
            </span>
            <span>
              {event.seatsAvailable} seat{event.seatsAvailable === 1 ? '' : 's'} available
            </span>
          </p>
        </div>

        <div className="mt-auto pt-3 border-t border-light-outline-variant/60 flex flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Ticket Price
            </span>
            <span className="font-headline text-headline-sm text-light-primary tabular-nums">
              {formatCurrency(event.ticketPrice)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Link
              to={`/events/${event.id}`}
              className="text-center px-3 py-2 rounded border border-light-outline-variant text-light-on-surface font-label text-label-md hover:bg-light-surface-container-low transition-colors"
            >
              View Details
            </Link>

            {cannotBook ? (
              <button
                type="button"
                disabled
                aria-disabled="true"
                className="px-3 py-2 rounded bg-light-surface-container-high text-light-on-surface-variant font-label text-label-md cursor-not-allowed"
              >
                {started ? 'Event Started' : 'Sold Out'}
              </button>
            ) : (
              <Link
                to={`/events/${event.id}`}
                className="text-center px-3 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors"
              >
                Book Tickets
              </Link>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
