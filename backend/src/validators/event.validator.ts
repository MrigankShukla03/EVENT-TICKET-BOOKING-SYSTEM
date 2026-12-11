import { z } from 'zod';

const isoDateSchema = z
  .string({ required_error: 'Date and time is required' })
  .refine((val) => !Number.isNaN(Date.parse(val)), 'Invalid ISO date-time string')
  .transform((val) => new Date(val));

const nonNegativePriceSchema = z
  .union([z.number(), z.string()])
  .transform((val) => (typeof val === 'string' ? val.trim() : val))
  .refine((val) => {
    const num = Number(val);
    return Number.isFinite(num) && num >= 0;
  }, 'Ticket price must be a non-negative number')
  .refine((val) => /^\d+(\.\d{1,2})?$/.test(String(val)), 'Ticket price supports up to 2 decimals')
  .transform((val) => String(val));

export const uuidParamSchema = z.object({
  id: z.string().uuid('Invalid resource ID format'),
});

export const createEventSchema = z
  .object({
    eventCode: z
      .string({ required_error: 'Event code is required' })
      .trim()
      .min(2, 'Event code must be at least 2 characters')
      .max(50, 'Event code must not exceed 50 characters')
      .transform((v) => v.toUpperCase()),
    name: z
      .string({ required_error: 'Event name is required' })
      .trim()
      .min(2, 'Event name must be at least 2 characters')
      .max(200),
    venue: z
      .string({ required_error: 'Venue is required' })
      .trim()
      .min(2, 'Venue must be at least 2 characters')
      .max(200),
    category: z
      .string({ required_error: 'Category is required' })
      .trim()
      .min(2, 'Category must be at least 2 characters')
      .max(60),
    dateTime: isoDateSchema,
    ticketPrice: nonNegativePriceSchema,
    seatsAvailable: z
      .number({
        required_error: 'Available seats is required',
        invalid_type_error: 'Available seats must be a whole number',
      })
      .int('Available seats must be a whole number')
      .min(0, 'Available seats cannot be negative'),
  })
  .strip();

export const updateEventSchema = z
  .object({
    eventCode: z
      .string()
      .trim()
      .min(2, 'Event code must be at least 2 characters')
      .max(50)
      .transform((v) => v.toUpperCase())
      .optional(),
    name: z.string().trim().min(2).max(200).optional(),
    venue: z.string().trim().min(2).max(200).optional(),
    category: z.string().trim().min(2).max(60).optional(),
    dateTime: isoDateSchema.optional(),
    ticketPrice: nonNegativePriceSchema.optional(),
    seatsAvailable: z
      .number({ invalid_type_error: 'Available seats must be a whole number' })
      .int('Available seats must be a whole number')
      .min(0, 'Available seats cannot be negative')
      .optional(),
  })
  .strip()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one event field must be provided to update',
  });

export const addSeatsSchema = z
  .object({
    seats: z
      .number({
        required_error: 'Seats count is required',
        invalid_type_error: 'Seats must be a whole number',
      })
      .int('Seats must be a whole number')
      .min(1, 'Seats to add must be at least 1'),
  })
  .strip();

const optionalQueryNumber = z
  .string()
  .optional()
  .transform((v) => (v === undefined || v.trim() === '' ? undefined : Number(v)))
  .refine((v) => v === undefined || (Number.isFinite(v) && v >= 0), 'Price must be non-negative');

const optionalQueryDate = z
  .string()
  .optional()
  .transform((v) => (v === undefined || v.trim() === '' ? undefined : new Date(v)))
  .refine((v) => v === undefined || !Number.isNaN(v.getTime()), 'Invalid date filter');

export const listEventsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
  sortBy: z.enum(['dateTime', 'ticketPrice', 'name', 'seatsAvailable', 'createdAt']).default('dateTime'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
  includePast: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
});

export const searchEventsQuerySchema = listEventsQuerySchema
  .extend({
    name: z.string().trim().optional(),
    venue: z.string().trim().optional(),
    category: z.string().trim().optional(),
    dateFrom: optionalQueryDate,
    dateTo: optionalQueryDate,
    minPrice: optionalQueryNumber,
    maxPrice: optionalQueryNumber,
  })
  .refine(
    (q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice,
    { message: 'minPrice cannot be greater than maxPrice', path: ['minPrice'] },
  )
  .refine(
    (q) => q.dateFrom === undefined || q.dateTo === undefined || q.dateFrom <= q.dateTo,
    { message: 'dateFrom cannot be after dateTo', path: ['dateFrom'] },
  );

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
export type ListEventsQuery = z.infer<typeof listEventsQuerySchema>;
export type SearchEventsQuery = z.infer<typeof searchEventsQuerySchema>;
