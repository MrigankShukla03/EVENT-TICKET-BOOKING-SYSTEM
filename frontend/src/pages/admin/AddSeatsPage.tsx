import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Alert } from '../../components/ui/Alert';
import { Badge } from '../../components/ui/Badge';
import { LoadingSpinner } from '../../components/ui/FeedbackStates';
import { useToast } from '../../hooks/useToast';
import { extractApiErrorMessage } from '../../services/apiClient';
import { eventsApi } from '../../services/eventsApi';
import type { EventItem } from '../../types/api';
import { formatEventDateTime } from '../../utils/formatters';

const PRESET_SEAT_ADDITIONS = [10, 25, 50, 100] as const;

export function AddSeatsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [seatsToAdd, setSeatsToAdd] = useState('25');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!id) return;
      setIsLoading(true);
      setLoadError(null);
      try {
        const data = await eventsApi.getById(id);
        if (active) setEvent(data);
      } catch (err) {
        if (active) setLoadError(extractApiErrorMessage(err, 'Could not load event.'));
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [id]);

  if (isLoading) return <LoadingSpinner label="Loading event inventory..." />;

  if (loadError || !event) {
    return (
      <div className="flex flex-col gap-gutter-md max-w-2xl">
        <Alert variant="error">{loadError ?? 'Event not found.'}</Alert>
        <Link to="/admin/events" className="font-label text-label-md text-accent hover:underline">
          ← Back to Manage Events
        </Link>
      </div>
    );
  }

  const parsedSeats = Number(seatsToAdd);
  const isValidSeats = Number.isInteger(parsedSeats) && parsedSeats >= 1;
  const projectedTotal = isValidSeats ? event.seatsAvailable + parsedSeats : event.seatsAvailable;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!isValidSeats) {
      setSubmitError('Please enter a whole number of at least 1 seat to add.');
      return;
    }

    setIsSubmitting(true);
    try {
      const updated = await eventsApi.addSeats(event.id, parsedSeats);
      const message = `Added ${parsedSeats} seat(s) to ${updated.eventCode}. New available inventory: ${updated.seatsAvailable}.`;
      showToast({ variant: 'success', message });
      navigate('/admin/events', {
        replace: true,
        state: { successMessage: message },
      });
    } catch (err) {
      setSubmitError(extractApiErrorMessage(err, 'Unable to add seats.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl flex flex-col gap-gutter-lg">
      <Link
        to="/admin/events"
        className="inline-flex w-fit items-center gap-1.5 font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface"
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          arrow_back
        </span>
        <span>Back to Manage Events</span>
      </Link>

      <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl shadow-card flex flex-col gap-gutter-lg">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-gutter-md border-b border-light-outline-variant">
          <div>
            <Badge variant="code">{event.eventCode}</Badge>
            <h2 className="font-headline text-headline-md text-light-on-surface mt-1">
              {event.name}
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {formatEventDateTime(event.dateTime)} · {event.venue}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-gutter-md">
          <div className="rounded bg-light-surface-container-low border border-light-outline-variant p-gutter-md">
            <p className="font-label text-label-sm text-light-on-surface-variant">
              Current Available Seats
            </p>
            <p className="font-headline text-headline-lg text-light-on-surface tabular-nums mt-1">
              {event.seatsAvailable}
            </p>
          </div>
          <div className="rounded bg-light-secondary-container/60 border border-light-secondary/30 p-gutter-md">
            <p className="font-label text-label-sm text-light-on-secondary-container">
              Projected Inventory
            </p>
            <p className="font-headline text-headline-lg text-light-secondary tabular-nums mt-1">
              {projectedTotal}
            </p>
          </div>
        </div>

        {submitError && <Alert variant="error">{submitError}</Alert>}

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md" noValidate>
          <div>
            <label
              htmlFor="seats-to-add"
              className="block font-label text-label-md text-light-on-surface mb-1.5"
            >
              Number of Seats to Add
            </label>
            <input
              id="seats-to-add"
              type="number"
              min={1}
              step={1}
              value={seatsToAdd}
              onChange={(e) => setSeatsToAdd(e.target.value)}
              className="w-full rounded border-light-outline-variant font-mono text-mono-md focus:border-accent focus:ring-accent"
            />
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Quick add:
              </span>
              {PRESET_SEAT_ADDITIONS.map((amount) => (
                <button
                  key={amount}
                  type="button"
                  onClick={() => setSeatsToAdd(String(amount))}
                  className="px-2.5 py-1 rounded-full bg-light-surface-container text-light-on-surface font-mono text-mono-sm hover:bg-light-secondary-container hover:text-light-on-secondary-container transition-colors"
                >
                  +{amount}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-gutter-sm pt-2">
            <button
              type="button"
              onClick={() => navigate('/admin/events')}
              className="px-4 py-2.5 rounded border border-light-outline-variant text-light-on-surface font-label text-label-md hover:bg-light-surface-container-low"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60"
            >
              {isSubmitting ? 'Updating Seats...' : 'Add Seats'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
