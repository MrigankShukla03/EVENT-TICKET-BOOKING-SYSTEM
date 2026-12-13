import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import { prisma } from './config/prisma';
import { errorHandler } from './middleware/errorHandler';
import { NotFoundError } from './errors/AppError';
import { apiRouter } from './routes';

export function createApp() {
  const app = express();

  const allowedOrigins = env.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(helmet());
  app.use(
    cors({
      origin: allowedOrigins.length === 1 ? allowedOrigins[0] : allowedOrigins,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));

  if (env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  const healthHandler: express.RequestHandler = async (_req, res, next) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.status(200).json({
        data: {
          status: 'ok',
          database: 'connected',
        },
      });
    } catch (error) {
      next(error);
    }
  };

  app.get('/health', healthHandler);
  app.get('/api/health', healthHandler);

  app.use('/api', apiRouter);

  app.use((_req, _res, next) => {
    next(new NotFoundError('API endpoint not found', 'ROUTE_NOT_FOUND'));
  });

  app.use(errorHandler);

  return app;
}
