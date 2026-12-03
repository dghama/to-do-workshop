import { jest } from '@jest/globals';
import { aTaskResponse } from '@test-utils/task.fixtures';
import { ApiError } from '@services/api-client';

jest.unstable_mockModule('@config/env', () => ({
  parseWebEnvironment: () => ({ apiBaseUrl: 'http://localhost:3000/api/v1' }),
}));

const { getTodayTasks } = await import('../services/get-today-tasks');

function fetchReturning(status: number, body: unknown) {
  return (async () =>
    ({
      status,
      ok: status >= 200 && status < 300,
      json: async () => body,
      headers: new Headers(),
    }) as Response) as (input: URL, init?: RequestInit) => Promise<Response>;
}

describe('getTodayTasks', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('requests the selected date and validates the task list response', async () => {
    const task = aTaskResponse({ scheduledDate: '2026-11-27' });
    const calls: URL[] = [];
    globalThis.fetch = (async (input: URL, init?: RequestInit) => {
      calls.push(input);
      return fetchReturning(200, { data: [task] })(input, init);
    }) as typeof fetch;

    await expect(getTodayTasks('2026-11-27')).resolves.toEqual([task]);

    expect(calls[0]?.pathname).toBe('/api/v1/tasks');
    expect(calls[0]?.searchParams.get('scheduledDate')).toBe('2026-11-27');
  });

  it('returns an empty list without treating it as an error', async () => {
    globalThis.fetch = fetchReturning(200, { data: [] }) as typeof fetch;

    await expect(getTodayTasks('2026-11-27')).resolves.toEqual([]);
  });

  it('surfaces a safe API error on failure', async () => {
    globalThis.fetch = fetchReturning(500, {
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected error occurred.',
        requestId: 'request-1',
      },
    }) as typeof fetch;

    await expect(getTodayTasks('2026-11-27')).rejects.toBeInstanceOf(ApiError);
  });

  it('rejects invalid local dates before making a request', async () => {
    let requestCount = 0;
    globalThis.fetch = (async () => {
      requestCount += 1;
      return fetchReturning(200, { data: [] })(new URL('http://localhost'));
    }) as typeof fetch;

    await expect(getTodayTasks('2026-02-29')).rejects.toThrow();
    expect(requestCount).toBe(0);
  });
});
