import type { NextFunction, Request, Response } from 'express';
import { adminService } from '../services/admin.service';

export class AdminController {
  async dashboard(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const summary = await adminService.getDashboardSummary();
      res.status(200).json({ data: summary });
    } catch (error) {
      next(error);
    }
  }
}

export const adminController = new AdminController();
