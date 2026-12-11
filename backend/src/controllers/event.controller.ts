import type { NextFunction, Request, Response } from 'express';
import { eventService } from '../services/event.service';
import {
  listEventsQuerySchema,
  searchEventsQuerySchema,
  uuidParamSchema,
  type AddSeatsInput,
  type CreateEventInput,
  type UpdateEventInput,
} from '../validators/event.validator';

export class EventController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const event = await eventService.createEvent(req.body as CreateEventInput);
      res.status(201).json({ data: { event } });
    } catch (error) {
      next(error);
    }
  }

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = listEventsQuerySchema.parse(req.query);
      const { events, meta } = await eventService.listEvents(query);
      res.status(200).json({ data: { events }, meta });
    } catch (error) {
      next(error);
    }
  }

  async search(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = searchEventsQuerySchema.parse(req.query);
      const { events, meta } = await eventService.searchEvents(query);
      res.status(200).json({ data: { events }, meta });
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = uuidParamSchema.parse(req.params);
      const event = await eventService.getEventById(id);
      res.status(200).json({ data: { event } });
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = uuidParamSchema.parse(req.params);
      const event = await eventService.updateEvent(id, req.body as UpdateEventInput);
      res.status(200).json({ data: { event } });
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = uuidParamSchema.parse(req.params);
      const result = await eventService.deleteEvent(id);
      res.status(200).json({ data: result });
    } catch (error) {
      next(error);
    }
  }

  async addSeats(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = uuidParamSchema.parse(req.params);
      const event = await eventService.addSeats(id, req.body as AddSeatsInput);
      res.status(200).json({ data: { event } });
    } catch (error) {
      next(error);
    }
  }
}

export const eventController = new EventController();
