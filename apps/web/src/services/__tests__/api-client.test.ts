import { z } from 'zod';
import { aTaskResponse } from '@test-utils/task.fixtures';
import { ApiError, createApiClient } from '@services/api-client';

const taskSchema = z.object({ title: z.string() });

function fetchReturning(status: number, body: unknown) {
  return (async () =>
    ({
      status,
      ok: status >= 200 && status < 300,
      json: async () => body,
      headers: new Headers(),
    }) as Response) as (input: URL, init?: RequestInit) => Promise<Response>;
}

describe('createApiClient', () => {
  it('unwraps and validates a success envelope', async () => {
    const client = createApiClient(
      'http://localhost:3000/api/v1/',
      fetchReturning(200, {
        data: { title: 'Plan release' },
      }),
    );

    await expect(client.request('tasks', taskSchema)).resolves.toEqual({ title: 'Plan release' });
  });

  it('returns null for an empty 204 response', async () => {
    const client = createApiClient('http://localhost:3000/api/v1', fetchReturning(204, null));

    await expect(client.request('tasks', taskSchema)).resolves.toBeNull();
  });

  it('throws a typed ApiError for a structured failure', async () => {
    const client = createApiClient(
      'http://localhost:3000/api/v1',
      fetchReturning(400, {
        error: {
          code: 'INVALID_REQUEST_BODY',
          message: 'Request body validation failed.',
          requestId: 'request-1',
        },
      }),
    );

    await expect(client.request('tasks', taskSchema)).rejects.toMatchObject({
      name: 'ApiError',
      status: 400,
      code: 'INVALID_REQUEST_BODY',
      requestId: 'request-1',
    });
  });

  it('falls back to a generic message for an unstructured failure', async () => {
    const client = createApiClient('http://localhost:3000/api/v1', fetchReturning(500, {}));

    await expect(client.request('tasks', taskSchema)).rejects.toBeInstanceOf(ApiError);
  });

  it('rejects a success payload that does not satisfy the schema', async () => {
    const client = createApiClient(
      'http://localhost:3000/api/v1',
      fetchReturning(200, {
        data: { title: 42 },
      }),
    );

    await expect(client.request('tasks', taskSchema)).rejects.toThrow();
  });

  it('serializes a request body with the expected method', async () => {
    const calls: Array<{ url: URL; init: RequestInit | undefined }> = [];
    const fetchImplementation = (async (url: URL, init?: RequestInit) => {
      calls.push({ url, init });
      return {
        status: 201,
        ok: true,
        json: async () => ({ data: aTaskResponse() }),
        headers: new Headers(),
      } as Response;
    }) as (input: URL, init?: RequestInit) => Promise<Response>;
    const client = createApiClient('http://localhost:3000/api/v1', fetchImplementation);

    await client.request('tasks', z.object({ title: z.string() }), {
      method: 'POST',
      body: { title: 'Plan release' },
    });

    expect(calls[0]?.url.pathname).toBe('/api/v1/tasks');
    expect(calls[0]?.init?.method).toBe('POST');
    expect(calls[0]?.init?.body).toBe(JSON.stringify({ title: 'Plan release' }));
  });
});
