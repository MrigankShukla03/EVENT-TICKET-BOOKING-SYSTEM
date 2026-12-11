import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Alert } from '../../components/ui/Alert';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/FeedbackStates';
import { Modal } from '../../components/ui/Modal';
import { TableSkeleton } from '../../components/ui/Skeletons';
import { useToast } from '../../hooks/useToast';
import { extractApiErrorMessage } from '../../services/apiClient';
import { eventsApi } from '../../services/eventsApi';
import type { EventItem } from '../../types/api';
import {
  formatCurrency,
  formatEventDateTime,
  isEventLowCapacity,
  isEventSoldOut,
  isEventStarted,
} from '../../utils/formatters';

export function ManageEventsPage() {
  const location = useLocation();
  const { showToast } = useToast();
  const flashSuccess = (location.state as { successMessage?: string } | null)?.successMessage ?? null;

  const [events, setEvents] = useState<EventItem[]>([]);
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(flashSuccess);
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadEvents = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await eventsApi.list({
        page: 1,
        limit: 100,
        sortBy: 'dateTime',
        sortOrder: 'asc',
        includePast: true,
      });
      setEvents(result.events);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to load events.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const filteredEvents = events.filter((event) => {
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return (
      event.name.toLowerCase().includes(q) ||
      event.eventCode.toLowerCase().includes(q) ||
      event.venue.toLowerCase().includes(q) ||
      event.category.toLowerCase().includes(q)
    );
  });

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      const res = await eventsApi.remove(deleteTarget.id);
      setSuccessMessage(res.message);
      showToast({ variant: 'success', message: res.message });
      setDeleteTarget(null);
      await loadEvents();
    } catch (err) {
      const msg = extractApiErrorMessage(err, 'Unable to delete event.');
      setDeleteError(msg);
      showToast({ variant: 'error', message: msg });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <p className="font-body text-body-md text-light-on-surface-variant">
          View, edit, allocate extra seats, or remove events. Events with confirmed bookings are
          protected against deletion (HTTP 409); cancelled booking history is always preserved.
        </p>

        <div className="w-full sm:w-72 shrink-0">
          <label htmlFor="admin-event-filter" className="sr-only">
            Filter events
          </label>
          <input
            id="admin-event-filter"
            type="search"
            placeholder="Filter by code, name, venue..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded border-light-outline-variant bg-light-surface-container-lowest font-body text-body-md focus:border-accent focus:ring-accent"
          />
        </div>
      </div>

      {successMessage && <Alert variant="success">{successMessage}</Alert>}
      {error && <Alert variant="error">{error}</Alert>}

      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : filteredEvents.length === 0 ? (
        <EmptyState
          icon="event"
          title="No events found"
          description="Create your first event or adjust your search query."
          action={
            <Link
              to="/admin/events/new"
              className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md"
            >
              Add Event
            </Link>
          }
        />
      ) : (
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                    Code
                  </th>
                  <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                    Event &amp; Venue
                  </th>
                  <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                    Category
                  </th>
                  <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                    Date &amp; Time
                  </th>
                  <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                    Price
                  </th>
                  <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                    Seats
                  </th>
                  <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant/60 font-body text-body-sm">
                {filteredEvents.map((event) => {
                  const started = isEventStarted(event.dateTime);
                  const soldOut = isEventSoldOut(event.seatsAvailable);
                  const low = isEventLowCapacity(event.seatsAvailable);

                  return (
                    <tr key={event.id} className="hover:bg-light-surface-container-low/50">
                      <td className="px-4 py-3">
                        <Badge variant="code">{event.eventCode}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-title text-title-sm text-light-on-surface">
                          {event.name}
                        </p>
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          {event.venue}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="category">{event.category}</Badge>
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        <p className="text-light-on-surface">
                          {formatEventDateTime(event.dateTime)}
                        </p>
                        {started && <Badge variant="neutral">Event Started</Badge>}
                      </td>
                      <td className="px-4 py-3 font-mono text-mono-sm tabular-nums">
                        {formatCurrency(event.ticketPrice)}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {soldOut ? (
                          <Badge variant="error">SOLD OUT (0)</Badge>
                        ) : low ? (
                          <Badge variant="warning">{event.seatsAvailable} left</Badge>
                        ) : (
                          <Badge variant="success">{event.seatsAvailable}</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex flex-wrap justify-end items-center gap-1.5">
                          <Link
                            to={`/events/${event.id}`}
                            className="px-2.5 py-1.5 rounded border border-light-outline-variant text-accent font-label text-label-sm hover:bg-accent-container/40"
                          >
                            View
                          </Link>
                          <Link
                            to={`/admin/events/${event.id}/add-seats`}
                            className="px-2.5 py-1.5 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm hover:opacity-90"
                          >
                            Add Seats
                          </Link>
                          <Link
                            to={`/admin/events/${event.id}/edit`}
                            className="px-2.5 py-1.5 rounded border border-light-outline-variant text-light-on-surface font-label text-label-sm hover:bg-light-surface-container-low"
                          >
                            Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteError(null);
                              setDeleteTarget(event);
                            }}
                            className="px-2.5 py-1.5 rounded border border-light-error text-light-error font-label text-label-sm hover:bg-light-error-container"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Delete Event Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !isDeleting && setDeleteTarget(null)}
        title="Delete Event Confirmation"
      >
        {deleteTarget && (
          <div className="flex flex-col gap-gutter-md">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-full bg-light-error-container text-light-error flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  delete_forever
                </span>
              </div>
              <div>
                <h2 className="font-headline text-headline-sm text-light-on-surface">
                  Delete Event {deleteTarget.eventCode}?
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant mt-1">
                  This removes <strong className="text-light-on-surface">{deleteTarget.name}</strong>{' '}
                  from active listings. Deletion is blocked with HTTP 409 if confirmed bookings
                  exist; cancelled booking history is always preserved.
                </p>
              </div>
            </div>

            <div className="rounded bg-light-surface-container-low border border-light-outline-variant p-gutter-md font-body text-body-sm text-light-on-surface-variant">
              <p className="font-title text-title-sm text-light-on-surface">
                {formatEventDateTime(deleteTarget.dateTime)} · {deleteTarget.venue}
              </p>
              <p className="mt-0.5 tabular-nums">
                {formatCurrency(deleteTarget.ticketPrice)} · {deleteTarget.seatsAvailable} seats
                remaining
              </p>
            </div>

            {deleteError && <Alert variant="error">{deleteError}</Alert>}

            <div className="flex items-center justify-end gap-gutter-sm pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded border border-light-outline-variant text-light-on-surface font-label text-label-md hover:bg-light-surface-container-low"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded bg-light-error text-light-on-error font-label text-label-md hover:opacity-95 disabled:opacity-60"
              >
                {isDeleting ? 'Deleting...' : 'Delete Event'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
