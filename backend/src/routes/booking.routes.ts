import { Router } from 'express';
import { bookingController } from '../controllers/booking.controller';
import { authenticate } from '../middleware/authenticate';

const router = Router();

router.use(authenticate);

// IMPORTANT: /me must be registered before /:id
router.get('/me', (req, res, next) => bookingController.myBookings(req, res, next));
router.get('/:id', (req, res, next) => bookingController.getById(req, res, next));
router.post('/:id/cancel', (req, res, next) => bookingController.cancel(req, res, next));

export const bookingRouter = router;
