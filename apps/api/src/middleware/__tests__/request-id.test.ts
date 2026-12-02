import express from 'express';
import request from 'supertest';
import { requestIdMiddleware } from '@middleware/request-id.js';

const app = express();
app.use(requestIdMiddleware);
app.get('/', (_request, response) => {
  response.json({ requestId: response.locals.requestId });
});

describe('requestIdMiddleware', () => {
  it('generates a request id when the caller does not supply one', async () => {
    const response = await request(app).get('/');

    expect(response.headers['x-request-id']).toMatch(/^[\w.:-]{1,128}$/);
    expect(response.body.requestId).toBe(response.headers['x-request-id']);
  });

  it('propagates a well-formed incoming request id', async () => {
    const response = await request(app).get('/').set('x-request-id', 'trace-123');

    expect(response.body.requestId).toBe('trace-123');
  });

  it('replaces an unsafe incoming request id', async () => {
    const response = await request(app).get('/').set('x-request-id', 'bad value');

    expect(response.body.requestId).not.toBe('bad value');
  });
});
