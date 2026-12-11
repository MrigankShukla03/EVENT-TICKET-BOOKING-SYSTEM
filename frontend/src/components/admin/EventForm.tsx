import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { APP_LOCALE_CONFIG } from '../../config/locale';
import type { EventMutationPayload } from '../../services/eventsApi';
import { combineDateAndTimeToIso, EVENT_CATEGORIES } from '../../utils/formatters';
import { Alert } from '../ui/Alert';

const eventFormSchema = z.object({
  eventCode: z
    .string()
    .trim()
    .min(2, 'Event code must be at least 2 characters')
    .max(50, 'Event code must be 50 characters or fewer'),
  name: z.string().trim().min(2, 'Event name must be at least 2 characters').max(200),
  venue: z.string().trim().min(2, 'Venue must be at least 2 characters').max(200),
  category: z.string().trim().min(2, 'Category is required').max(60),
  eventDate: z.string().min(1, 'Event date is required'),
  eventTime: z.string().min(1, 'Event time is required'),
  ticketPrice: z
    .string()
    .trim()
    .refine((v) => /^\d+(\.\d{1,2})?$/.test(v) && Number(v) >= 0, {
      message: 'Enter a valid non-negative price (up to 2 decimal places)',
    }),
  seatsAvailable: z.coerce
    .number({ invalid_type_error: 'Enter a whole number of seats' })
    .int('Seats must be a whole number')
    .min(0, 'Seats cannot be negative'),
});

export type EventFormValues = z.infer<typeof eventFormSchema>;

export function EventForm({
  defaultValues,
  submitLabel,
  submittingLabel,
  serverError,
  onSubmit,
  onCancel,
}: {
  defaultValues?: Partial<EventFormValues>;
  submitLabel: string;
  submittingLabel: string;
  serverError: string | null;
  onSubmit: (payload: EventMutationPayload) => Promise<void>;
  onCancel: () => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      eventCode: defaultValues?.eventCode ?? '',
      name: defaultValues?.name ?? '',
      venue: defaultValues?.venue ?? '',
      category: defaultValues?.category ?? 'Concert',
      eventDate: defaultValues?.eventDate ?? '',
      eventTime: defaultValues?.eventTime ?? '19:00',
      ticketPrice: defaultValues?.ticketPrice ?? '',
      seatsAvailable: defaultValues?.seatsAvailable ?? 50,
    },
  });

  const handleValidSubmit = async (values: EventFormValues) => {
    await onSubmit({
      eventCode: values.eventCode.trim().toUpperCase(),
      name: values.name.trim(),
      venue: values.venue.trim(),
      category: values.category.trim(),
      dateTime: combineDateAndTimeToIso(values.eventDate, values.eventTime),
      ticketPrice: values.ticketPrice.trim(),
      seatsAvailable: values.seatsAvailable,
    });
  };

  return (
    <form
      onSubmit={handleSubmit(handleValidSubmit)}
      className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl shadow-card flex flex-col gap-gutter-lg max-w-3xl"
      noValidate
    >
      {serverError && <Alert variant="error">{serverError}</Alert>}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
        <div>
          <label
            htmlFor="event-code"
            className="block font-label text-label-md text-light-on-surface mb-1.5"
          >
            Event Code
          </label>
          <input
            id="event-code"
            type="text"
            placeholder="EVT-1050"
            {...register('eventCode')}
            className="w-full rounded border-light-outline-variant font-mono text-mono-md uppercase focus:border-accent focus:ring-accent"
          />
          {errors.eventCode && (
            <p className="mt-1 font-body text-body-sm text-light-error">
              {errors.eventCode.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="event-category"
            className="block font-label text-label-md text-light-on-surface mb-1.5"
          >
            Category
          </label>
          <select
            id="event-category"
            {...register('category')}
            className="w-full rounded border-light-outline-variant font-body text-body-md focus:border-accent focus:ring-accent"
          >
            {EVENT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          {errors.category && (
            <p className="mt-1 font-body text-body-sm text-light-error">
              {errors.category.message}
            </p>
          )}
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="event-name"
            className="block font-label text-label-md text-light-on-surface mb-1.5"
          >
            Event Name
          </label>
          <input
            id="event-name"
            type="text"
            placeholder="Midnight Synthwave Live"
            {...register('name')}
            className="w-full rounded border-light-outline-variant font-body text-body-md focus:border-accent focus:ring-accent"
          />
          {errors.name && (
            <p className="mt-1 font-body text-body-sm text-light-error">{errors.name.message}</p>
          )}
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="event-venue"
            className="block font-label text-label-md text-light-on-surface mb-1.5"
          >
            Venue
          </label>
          <input
            id="event-venue"
            type="text"
            placeholder="Royal Opera House, Mumbai"
            {...register('venue')}
            className="w-full rounded border-light-outline-variant font-body text-body-md focus:border-accent focus:ring-accent"
          />
          {errors.venue && (
            <p className="mt-1 font-body text-body-sm text-light-error">{errors.venue.message}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="event-date"
            className="block font-label text-label-md text-light-on-surface mb-1.5"
          >
            Event Date
          </label>
          <input
            id="event-date"
            type="date"
            {...register('eventDate')}
            className="w-full rounded border-light-outline-variant font-body text-body-md focus:border-accent focus:ring-accent"
          />
          {errors.eventDate && (
            <p className="mt-1 font-body text-body-sm text-light-error">
              {errors.eventDate.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="event-time"
            className="block font-label text-label-md text-light-on-surface mb-1.5"
          >
            Event Time ({APP_LOCALE_CONFIG.timeZoneLabel})
          </label>
          <input
            id="event-time"
            type="time"
            {...register('eventTime')}
            className="w-full rounded border-light-outline-variant font-body text-body-md focus:border-accent focus:ring-accent"
          />
          {errors.eventTime && (
            <p className="mt-1 font-body text-body-sm text-light-error">
              {errors.eventTime.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="event-price"
            className="block font-label text-label-md text-light-on-surface mb-1.5"
          >
            Ticket Price ({APP_LOCALE_CONFIG.currencySymbol})
          </label>
          <input
            id="event-price"
            type="text"
            inputMode="decimal"
            placeholder="1499.00"
            {...register('ticketPrice')}
            className="w-full rounded border-light-outline-variant font-mono text-mono-md focus:border-accent focus:ring-accent"
          />
          {errors.ticketPrice && (
            <p className="mt-1 font-body text-body-sm text-light-error">
              {errors.ticketPrice.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="event-seats"
            className="block font-label text-label-md text-light-on-surface mb-1.5"
          >
            Initial Available Seats
          </label>
          <input
            id="event-seats"
            type="number"
            min={0}
            step={1}
            {...register('seatsAvailable')}
            className="w-full rounded border-light-outline-variant font-mono text-mono-md focus:border-accent focus:ring-accent"
          />
          {errors.seatsAvailable && (
            <p className="mt-1 font-body text-body-sm text-light-error">
              {errors.seatsAvailable.message}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-end gap-gutter-sm pt-gutter-md border-t border-light-outline-variant">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2.5 rounded border border-light-outline-variant text-light-on-surface font-label text-label-md hover:bg-light-surface-container-low"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-5 py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60 transition-colors"
        >
          {isSubmitting ? submittingLabel : submitLabel}
        </button>
      </div>
    </form>
  );
}
