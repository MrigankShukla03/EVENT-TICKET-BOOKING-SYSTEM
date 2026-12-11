import { Role } from '@prisma/client';
import { Router } from 'express';
import { bookingController } from '../controllers/booking.controller';
import { eventController } from '../controllers/event.controller';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { validateBody } from '../middleware/validate';
import { createBookingSchema } from '../validators/booking.validator';
import {
  addSeatsSchema,
  createEventSchema,
  updateEventSchema,
} from '../validators/event.validator';

const router = Router();

// All event endpoints require valid JWT authentication
router.use(authenticate);

// IMPORTANT: /search must be registered before /:id
router.get('/search', (req, res, next) => eventController.search(req, res, next));
router.get('/', (req, res, next) => eventController.list(req, res, next));
router.get('/:id', (req, res, next) => eventController.getById(req, res, next));

// Authenticated customer ticket booking
router.post('/:id/book', validateBody(createBookingSchema), (req, res, next) =>
  bookingController.bookEvent(req, res, next),
);

// Admin-only event management endpoints
router.post('/', authorize(Role.ADMIN), validateBody(createEventSchema), (req, res, next) =>
  eventController.create(req, res, next),
);

router.put('/:id', authorize(Role.ADMIN), validateBody(updateEventSchema), (req, res, next) =>
  eventController.update(req, res, next),
);

router.delete('/:id', authorize(Role.ADMIN), (req, res, next) =>
  eventController.remove(req, res, next),
);

router.post(
  '/:id/add-seats',
  authorize(Role.ADMIN),
  validateBody(addSeatsSchema),
  (req, res, next) => eventController.addSeats(req, res, next),
);

export const eventRouter = router;
