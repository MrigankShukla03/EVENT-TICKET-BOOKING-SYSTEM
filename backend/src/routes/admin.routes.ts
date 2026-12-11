import { Role } from '@prisma/client';
import { Router } from 'express';
import { adminController } from '../controllers/admin.controller';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';

const router = Router();

router.use(authenticate, authorize(Role.ADMIN));

router.get('/dashboard', (req, res, next) => adminController.dashboard(req, res, next));

export const adminRouter = router;
