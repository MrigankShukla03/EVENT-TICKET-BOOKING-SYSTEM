import { BookingStatus } from '@prisma/client';
import { z } from 'zod';

export const createBookingSchema = z
  .object({
    tickets: z
      .number({
        required_error: 'Ticket count is required',
        invalid_type_error: 'Ticket count must be a whole number of at least 1',
      })
      .int('Ticket count must be a whole number of at least 1')
      .min(1, 'Ticket count must be a whole number of at least 1'),
  })
  .strip();

export const listMyBookingsQuerySchema = z.object({
  status: z.nativeEnum(BookingStatus).optional(),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type ListMyBookingsQuery = z.infer<typeof listMyBookingsQuerySchema>;
