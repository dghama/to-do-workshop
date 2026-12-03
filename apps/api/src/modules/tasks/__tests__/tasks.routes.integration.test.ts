import request from 'supertest';
import {
  API_TASKS_PATH,
  type CreateTaskRequest,
  type GetTasksByScheduledDateQuery,
} from '@todo/shared';
import { createTestApp } from '@test-utils/app.js';
import { aCreateTaskRequest, aTask, aTaskEntity } from '@test-utils/task.fixtures.js';

const createdTask = aTask({
  description: 'Coordinate the team',
  scheduledDate: '2026-11-27',
  startTime: '09:30',
  endTime: '10:30',
});

describe('task creation API', () => {
  it('creates a task and returns the standard success envelope', async () => {
    const calls: CreateTaskRequest[] = [];
    const app = createTestApp({
      createTaskUseCase: {
        async execute(input) {
          calls.push(input);
          return aTaskEntity(createdTask);
        },
      },
    });

    const response = await request(app)
      .post(API_TASKS_PATH)
      .send(
        aCreateTaskRequest({
          description: 'Coordinate the team',
          scheduledDate: '2026-11-27',
          startTime: '09:30',
          endTime: '10:30',
        }),
      );

    expect(response.status).toBe(201);
    expect(response.body.data).toEqual(createdTask);
    expect(response.headers['x-request-id']).toBeTruthy();
    expect(calls).toEqual([
      aCreateTaskRequest({
        description: 'Coordinate the team',
        scheduledDate: '2026-11-27',
        startTime: '09:30',
        endTime: '10:30',
      }),
    ]);
  });

  it.each([
    [aCreateTaskRequest({ title: '   ' }), 'title'],
    [aCreateTaskRequest({ startTime: '09:00', endTime: '09:00' }), 'endTime'],
    [aCreateTaskRequest({ startTime: '10:00', endTime: '09:59' }), 'endTime'],
  ])('rejects invalid input %# with a 400 envelope', async (body, expectedField) => {
    let callCount = 0;
    const app = createTestApp({
      createTaskUseCase: {
        async execute() {
          callCount += 1;
          return aTaskEntity();
        },
      },
    });

    const response = await request(app).post(API_TASKS_PATH).send(body);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_REQUEST_BODY');
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: [expectedField] })]),
    );
    expect(callCount).toBe(0);
  });

  it('treats a JSON null body as a validation failure, not malformed JSON', async () => {
    let callCount = 0;
    const app = createTestApp({
      createTaskUseCase: {
        async execute() {
          callCount += 1;
          return aTaskEntity();
        },
      },
    });

    const response = await request(app)
      .post(API_TASKS_PATH)
      .set('Content-Type', 'application/json')
      .send('null');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_REQUEST_BODY');
    expect(callCount).toBe(0);
  });

  it('keeps genuinely malformed JSON in the INVALID_JSON envelope', async () => {
    const app = createTestApp();

    const response = await request(app)
      .post(API_TASKS_PATH)
      .set('Content-Type', 'application/json')
      .send('{"title":');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_JSON');
    expect(response.body.error.message).not.toContain('Unexpected token');
  });

  it('allows optional fields to be absent', async () => {
    const calls: CreateTaskRequest[] = [];
    const app = createTestApp({
      createTaskUseCase: {
        async execute(input) {
          calls.push(input);
          return aTaskEntity({ title: 'Unscheduled' });
        },
      },
    });

    const response = await request(app).post(API_TASKS_PATH).send({ title: 'Unscheduled' });

    expect(response.status).toBe(201);
    expect(response.body.data.completed).toBe(false);
    expect(calls).toEqual([{ title: 'Unscheduled' }]);
  });

  it('returns a safe 500 error when persistence fails', async () => {
    const app = createTestApp({
      createTaskUseCase: {
        async execute() {
          throw new Error('database connection secret');
        },
      },
    });

    const response = await request(app).post(API_TASKS_PATH).send(aCreateTaskRequest());

    expect(response.status).toBe(500);
    expect(response.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    expect(JSON.stringify(response.body)).not.toContain('database connection secret');
  });
});

describe('task list API', () => {
  it('returns the requested date results in the standard success envelope', async () => {
    const calls: GetTasksByScheduledDateQuery[] = [];
    const task = aTask({ scheduledDate: '2026-11-27', title: 'Today' });
    const app = createTestApp({
      listTasksByDateUseCase: {
        async execute(query) {
          calls.push(query);
          return [aTaskEntity(task)];
        },
      },
    });

    const response = await request(app).get(`${API_TASKS_PATH}?scheduledDate=2026-11-27`);

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([task]);
    expect(response.headers['x-request-id']).toBeTruthy();
    expect(calls).toEqual([{ scheduledDate: '2026-11-27' }]);
  });

  it('returns an empty list as a successful result', async () => {
    const app = createTestApp({
      listTasksByDateUseCase: {
        async execute() {
          return [];
        },
      },
    });

    const response = await request(app).get(`${API_TASKS_PATH}?scheduledDate=2026-11-27`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: [] });
  });

  it.each([undefined, '2026-02-29', '2026-13-01', '27-11-2026'])(
    'rejects a missing or invalid scheduled date: %s',
    async (scheduledDate) => {
      let callCount = 0;
      const app = createTestApp({
        listTasksByDateUseCase: {
          async execute() {
            callCount += 1;
            return [];
          },
        },
      });
      const path = scheduledDate
        ? `${API_TASKS_PATH}?scheduledDate=${scheduledDate}`
        : API_TASKS_PATH;

      const response = await request(app).get(path);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('INVALID_REQUEST_QUERY');
      expect(callCount).toBe(0);
    },
  );

  it('returns a safe error when loading tasks fails', async () => {
    const app = createTestApp({
      listTasksByDateUseCase: {
        async execute() {
          throw new Error('database connection secret');
        },
      },
    });

    const response = await request(app).get(`${API_TASKS_PATH}?scheduledDate=2026-11-27`);

    expect(response.status).toBe(500);
    expect(response.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    expect(JSON.stringify(response.body)).not.toContain('database connection secret');
  });
});
