import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../../app';
import { prisma } from '../../config/prisma';

describe('Health Check API', () => {
  const app = createApp();

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('returns 200 and confirms PostgreSQL database connectivity on /api/health and /health', async () => {
    const apiRes = await request(app).get('/api/health');

    expect(apiRes.status).toBe(200);
    expect(apiRes.body).toEqual({
      data: {
        status: 'ok',
        database: 'connected',
      },
    });

    const rootHealthRes = await request(app).get('/health');
    expect(rootHealthRes.status).toBe(200);
    expect(rootHealthRes.body).toEqual({
      data: {
        status: 'ok',
        database: 'connected',
      },
    });

    // UptimeRobot monitors may issue HEAD requests
    const headRes = await request(app).head('/api/health');
    expect(headRes.status).toBe(200);
  });

  it('returns structured 404 JSON for unknown routes', async () => {
    const response = await request(app).get('/api/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: {
        code: 'ROUTE_NOT_FOUND',
        message: 'API endpoint not found',
      },
    });
  });
});
