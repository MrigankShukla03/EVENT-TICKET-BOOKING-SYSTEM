import type { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../errors/AppError';
import { bookingService } from '../services/booking.service';
import {
  listMyBookingsQuerySchema,
  type CreateBookingInput,
} from '../validators/booking.validator';
import { uuidParamSchema } from '../validators/event.validator';

export class BookingController {
  async bookEvent(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new UnauthorizedError('Authentication required', 'UNAUTHORIZED');
      }
      const { id: eventId } = uuidParamSchema.parse(req.params);
      const { tickets } = req.body as CreateBookingInput;
      const booking = await bookingService.bookTickets(req.user.id, eventId, tickets);
      res.status(201).json({ data: { booking } });
    } catch (error) {
      next(error);
    }
  }

  async myBookings(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new UnauthorizedError('Authentication required', 'UNAUTHORIZED');
      }
      const { status } = listMyBookingsQuerySchema.parse(req.query);
      const bookings = await bookingService.getMyBookings(req.user.id, status);
      res.status(200).json({ data: { bookings } });
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new UnauthorizedError('Authentication required', 'UNAUTHORIZED');
      }
      const { id } = uuidParamSchema.parse(req.params);
      const booking = await bookingService.getBookingById(id, req.user);
      res.status(200).json({ data: { booking } });
    } catch (error) {
      next(error);
    }
  }

  async cancel(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new UnauthorizedError('Authentication required', 'UNAUTHORIZED');
      }
      const { id } = uuidParamSchema.parse(req.params);
      const booking = await bookingService.cancelBooking(id, req.user.id);
      res.status(200).json({ data: { booking } });
    } catch (error) {
      next(error);
    }
  }
}

export const bookingController = new BookingController();
