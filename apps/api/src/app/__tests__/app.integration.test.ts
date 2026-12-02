import request from 'supertest';
import { API_PREFIX } from '@todo/shared';
import { createTestApp } from '@test-utils/app.js';

describe('API foundation', () => {
  const app = createTestApp();

  it('returns a structured 404 response for unknown routes', async () => {
    const response = await request(app).get(`${API_PREFIX}/unknown`);

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
    expect(response.body.error.requestId).toBe(response.headers['x-request-id']);
  });

  it('applies baseline security headers', async () => {
    const response = await request(app).get(`${API_PREFIX}/health`);

    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-powered-by']).toBeUndefined();
  });
});
