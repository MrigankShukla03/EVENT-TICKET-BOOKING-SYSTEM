import { Link } from 'react-router-dom';
import type { EventItem } from '../../types/api';
import {
  formatCurrency,
  formatEventDateTime,
  getCategoryAccent,
  isEventLowCapacity,
  isEventSoldOut,
  isEventStarted,
} from '../../utils/formatters';
import { Badge } from '../ui/Badge';

export function EventCard({ event }: { event: EventItem }) {
  const started = isEventStarted(event.dateTime);
  const soldOut = isEventSoldOut(event.seatsAvailable);
  const lowSeats = isEventLowCapacity(event.seatsAvailable);
  const cannotBook = started || soldOut;
  const accent = getCategoryAccent(event.category);

  return (
    <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden shadow-card flex flex-col transition-transform duration-state-change hover:-translate-y-0.5">
      <div className={`relative h-36 bg-gradient-to-br ${accent.gradient} p-gutter-md flex flex-col justify-between`}>
        <div className="flex items-center justify-between gap-2">
          <span className="px-2.5 py-0.5 rounded-full bg-white/95 text-light-primary font-label text-label-sm">
            {event.category}
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-black/35 text-white font-mono text-mono-sm">
            {event.eventCode}
          </span>
        </div>
        <div className="flex items-end justify-between">
          <span className="material-symbols-outlined text-white/30 text-[44px]" aria-hidden="true">
            {accent.icon}
          </span>
          {started ? (
            <Badge variant="neutral">Event Started</Badge>
          ) : soldOut ? (
            <Badge variant="error">Sold Out</Badge>
          ) : lowSeats ? (
            <Badge variant="warning">{event.seatsAvailable} seats left</Badge>
          ) : (
            <Badge variant="success">{event.seatsAvailable} seats available</Badge>
          )}
        </div>
      </div>

      <div className="p-gutter-md flex-1 flex flex-col gap-3">
        <div>
          <h3 className="font-title text-title-lg text-light-on-surface line-clamp-2">
            {event.name}
          </h3>
        </div>

        <div className="flex flex-col gap-1.5 font-body text-body-sm text-light-on-surface-variant">
          <p className="flex items-center gap-1.5 tabular-nums">
            <span className="material-symbols-outlined text-light-secondary text-[16px]" aria-hidden="true">
              calendar_today
            </span>
            <span>{formatEventDateTime(event.dateTime)}</span>
          </p>
          <p className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-light-secondary text-[16px]" aria-hidden="true">
              location_on
            </span>
            <span className="truncate">{event.venue}</span>
          </p>
        </div>

        <div className="mt-auto pt-3 border-t border-light-outline-variant/60 flex items-center justify-between gap-3">
          <div>
            <p className="font-label text-label-sm text-light-on-surface-variant">Ticket Price</p>
            <p className="font-headline text-headline-sm text-light-primary tabular-nums">
              {formatCurrency(event.ticketPrice)}
            </p>
          </div>

          {cannotBook ? (
            <div className="flex items-center gap-2">
              <Link
                to={`/events/${event.id}`}
                className="px-3 py-2 rounded border border-light-outline-variant text-light-on-surface-variant font-label text-label-md hover:bg-light-surface-container-low"
              >
                Details
              </Link>
              <button
                type="button"
                disabled
                aria-disabled="true"
                className="px-3.5 py-2 rounded bg-light-surface-container-high text-light-on-surface-variant font-label text-label-md cursor-not-allowed"
              >
                {started ? 'Event Started' : 'Sold Out'}
              </button>
            </div>
          ) : (
            <Link
              to={`/events/${event.id}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors duration-state-change"
            >
              <span>Book</span>
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                arrow_forward
              </span>
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
