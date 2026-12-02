import express from 'express';
import request from 'supertest';
import { PaginationQuerySchema } from '@todo/shared';
import { createErrorHandler } from '@middleware/error-handler.js';
import { requestIdMiddleware } from '@middleware/request-id.js';
import { getValidatedBody, validateBody } from '@middleware/validate-body.js';
import { silentLogger } from '@test-utils/logger.js';

const app = express();

app.use(requestIdMiddleware);
app.use(express.json());
app.post('/validation', validateBody(PaginationQuerySchema), (_request, response) => {
  response.status(200).json({ data: getValidatedBody(response) });
});
app.use(createErrorHandler(silentLogger));

describe('validateBody middleware', () => {
  it('rejects invalid request bodies with a structured 400 response', async () => {
    const response = await request(app).post('/validation').send({ limit: 0 });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_REQUEST_BODY');
    expect(response.body.error.details).toHaveLength(1);
    expect(response.headers['x-request-id']).toBeDefined();
  });

  it('stores the parsed, coerced request body for downstream handlers', async () => {
    const response = await request(app).post('/validation').send({ limit: '12' });

    expect(response.status).toBe(200);
    expect(response.body.data.limit).toBe(12);
  });

  it('returns a safe 400 envelope for malformed JSON', async () => {
    const response = await request(app)
      .post('/validation')
      .set('Content-Type', 'application/json')
      .send('{"limit":');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_JSON');
    expect(response.body.error.message).not.toContain('Unexpected token');
  });
});
