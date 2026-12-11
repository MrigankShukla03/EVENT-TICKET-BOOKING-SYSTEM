import { Router } from 'express';
import { adminRouter } from './admin.routes';
import { authRouter } from './auth.routes';
import { bookingRouter } from './booking.routes';
import { eventRouter } from './event.routes';

const apiRouter = Router();

apiRouter.use('/auth', authRouter);
apiRouter.use('/events', eventRouter);
apiRouter.use('/bookings', bookingRouter);
apiRouter.use('/admin', adminRouter);

export { apiRouter };
