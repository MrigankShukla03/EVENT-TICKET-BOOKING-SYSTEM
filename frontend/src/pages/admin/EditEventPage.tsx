import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { EventForm } from '../../components/admin/EventForm';
import { Alert } from '../../components/ui/Alert';
import { LoadingSpinner } from '../../components/ui/FeedbackStates';
import { useToast } from '../../hooks/useToast';
import { extractApiErrorMessage } from '../../services/apiClient';
import { eventsApi, type EventMutationPayload } from '../../services/eventsApi';
import type { EventItem } from '../../types/api';
import { splitIsoToDateAndTime } from '../../utils/formatters';

export function EditEventPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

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
        if (active) setLoadError(extractApiErrorMessage(err, 'Could not load event for editing.'));
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [id]);

  if (isLoading) return <LoadingSpinner label="Loading event details..." />;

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

  const { date: eventDate, time: eventTime } = splitIsoToDateAndTime(event.dateTime);

  const handleUpdate = async (payload: EventMutationPayload) => {
    setServerError(null);
    try {
      const updated = await eventsApi.update(event.id, payload);
      const message = `Event "${updated.eventCode}" updated successfully.`;
      showToast({ variant: 'success', message });
      navigate('/admin/events', {
        replace: true,
        state: { successMessage: message },
      });
    } catch (err) {
      setServerError(extractApiErrorMessage(err, 'Failed to update event.'));
    }
  };

  return (
    <div className="flex flex-col gap-gutter-md">
      <p className="font-body text-body-md text-light-on-surface-variant">
        Updating <span className="font-mono text-mono-md text-light-primary">{event.eventCode}</span>{' '}
        — changing ticket price does not affect previously confirmed bookings.
      </p>

      <EventForm
        defaultValues={{
          eventCode: event.eventCode,
          name: event.name,
          venue: event.venue,
          category: event.category,
          eventDate,
          eventTime,
          ticketPrice: event.ticketPrice,
          seatsAvailable: event.seatsAvailable,
        }}
        submitLabel="Save Changes"
        submittingLabel="Saving Changes..."
        serverError={serverError}
        onSubmit={handleUpdate}
        onCancel={() => navigate('/admin/events')}
      />
    </div>
  );
}
