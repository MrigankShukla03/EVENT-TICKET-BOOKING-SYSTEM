import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EventForm } from '../../components/admin/EventForm';
import { useToast } from '../../hooks/useToast';
import { extractApiErrorMessage } from '../../services/apiClient';
import { eventsApi, type EventMutationPayload } from '../../services/eventsApi';

export function CreateEventPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [serverError, setServerError] = useState<string | null>(null);

  const handleCreate = async (payload: EventMutationPayload) => {
    setServerError(null);
    try {
      const created = await eventsApi.create(payload);
      const message = `Event "${created.eventCode} — ${created.name}" created.`;
      showToast({ variant: 'success', message });
      navigate('/admin/events', {
        replace: true,
        state: { successMessage: message },
      });
    } catch (err) {
      setServerError(extractApiErrorMessage(err, 'Failed to create event.'));
    }
  };

  return (
    <div className="flex flex-col gap-gutter-md">
      <p className="font-body text-body-md text-light-on-surface-variant">
        Create a new event with a unique event code, schedule, price, and initial seat inventory.
      </p>

      <EventForm
        submitLabel="Create Event"
        submittingLabel="Creating Event..."
        serverError={serverError}
        onSubmit={handleCreate}
        onCancel={() => navigate('/admin/events')}
      />
    </div>
  );
}
