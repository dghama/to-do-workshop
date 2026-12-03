import {
  CreateTaskRequestSchema,
  CreateTaskResponseSchema,
  GetTasksByScheduledDateQuerySchema,
  TaskListResponseSchema,
  TASK_TITLE_MAX_LENGTH,
} from '@modules/tasks/index.js';
import { aCreateTaskRequest, aTaskResponse } from '@test-utils/task.fixtures.js';

describe('CreateTaskRequestSchema', () => {
  it('trims the title and keeps independently optional scheduling fields', () => {
    expect(
      CreateTaskRequestSchema.parse(
        aCreateTaskRequest({ title: '  Plan release  ', startTime: '09:30' }),
      ),
    ).toEqual({ title: 'Plan release', startTime: '09:30' });
  });

  it.each(['', '   ', '\t'])('rejects a blank title: %j', (title) => {
    expect(CreateTaskRequestSchema.safeParse(aCreateTaskRequest({ title })).success).toBe(false);
  });

  it(`rejects a title longer than ${TASK_TITLE_MAX_LENGTH} characters`, () => {
    const title = 'x'.repeat(TASK_TITLE_MAX_LENGTH + 1);
    expect(CreateTaskRequestSchema.safeParse(aCreateTaskRequest({ title })).success).toBe(false);
  });

  it.each([
    ['10:00', '10:00'],
    ['10:00', '09:59'],
  ])('rejects an invalid paired time range %s-%s', (startTime, endTime) => {
    const result = CreateTaskRequestSchema.safeParse(aCreateTaskRequest({ startTime, endTime }));

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(['endTime']);
    }
  });

  it.each([{ startTime: '09:30' }, { endTime: '10:30' }, { scheduledDate: '2026-11-27' }, {}])(
    'accepts one-sided and unscheduled values: %j',
    (schedule) => {
      expect(CreateTaskRequestSchema.safeParse(aCreateTaskRequest(schedule)).success).toBe(true);
    },
  );

  it.each(['2026-02-29', '2026-13-01', '27-11-2026'])('rejects invalid dates: %s', (date) => {
    expect(
      CreateTaskRequestSchema.safeParse(aCreateTaskRequest({ scheduledDate: date })).success,
    ).toBe(false);
  });

  it.each(['24:00', '09:60', '9:30'])('rejects invalid times: %s', (time) => {
    expect(CreateTaskRequestSchema.safeParse(aCreateTaskRequest({ startTime: time })).success).toBe(
      false,
    );
  });

  it('accepts explicit nulls for optional fields', () => {
    expect(
      CreateTaskRequestSchema.parse(
        aCreateTaskRequest({
          description: null,
          scheduledDate: null,
          startTime: null,
          endTime: null,
        }),
      ),
    ).toEqual({
      title: 'Plan release',
      description: null,
      scheduledDate: null,
      startTime: null,
      endTime: null,
    });
  });
});

describe('CreateTaskResponseSchema', () => {
  it('parses a complete response and preserves nullable fields', () => {
    expect(CreateTaskResponseSchema.parse(aTaskResponse())).toEqual(aTaskResponse());
  });

  it('rejects a response with invalid timestamps or a missing id', () => {
    expect(
      CreateTaskResponseSchema.safeParse(aTaskResponse({ createdAt: 'yesterday' })).success,
    ).toBe(false);
    const withoutId: Record<string, unknown> = { ...aTaskResponse() };
    delete withoutId.id;
    expect(CreateTaskResponseSchema.safeParse(withoutId).success).toBe(false);
  });
});

describe('GetTasksByScheduledDateQuerySchema', () => {
  it('accepts a valid local calendar date', () => {
    expect(GetTasksByScheduledDateQuerySchema.parse({ scheduledDate: '2026-11-27' })).toEqual({
      scheduledDate: '2026-11-27',
    });
  });

  it.each([
    {},
    { scheduledDate: '2026-02-29' },
    { scheduledDate: '2026-13-01' },
    { scheduledDate: '27-11-2026' },
  ])('rejects a missing or invalid date query: %j', (query) => {
    expect(GetTasksByScheduledDateQuerySchema.safeParse(query).success).toBe(false);
  });
});

describe('TaskListResponseSchema', () => {
  it('accepts an empty task list', () => {
    expect(TaskListResponseSchema.parse([])).toEqual([]);
  });

  it('validates every task in the list', () => {
    expect(TaskListResponseSchema.parse([aTaskResponse()])).toEqual([aTaskResponse()]);
    expect(TaskListResponseSchema.safeParse([{ title: 'Missing task fields' }]).success).toBe(
      false,
    );
  });
});
