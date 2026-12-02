import { HTTP_STATUS } from '@constants/api';
import { EXPLICIT_NULL_SCENARIO, INCOMPLETE_SCHEDULE_SCENARIOS } from '@data/task-testdata';
import { aTaskRequest, uniqueTitle } from '@factories/index';
import { expect, test } from '@fixtures/api-test';
import { createTaskViaApi } from '@steps/index';
import { expectRequestId, expectSecurityHeaders, expectSuccessEnvelope } from '@assertions/index';
import { readTaskResponse } from '@utils/index';

test('creates a fully scheduled, incomplete task', async ({ tasksApi }) => {
  const input = aTaskRequest();

  const response = await createTaskViaApi(tasksApi, input);
  expect(response.status()).toBe(HTTP_STATUS.created);
  await expectSuccessEnvelope(response);

  const task = await readTaskResponse(response);
  expect(task).toMatchObject({ ...input, completed: false });
  expect(task.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  expect(Date.parse(task.createdAt)).not.toBeNaN();
  expect(Date.parse(task.updatedAt)).not.toBeNaN();
  expectRequestId(response);
  expectSecurityHeaders(response);
});

test('creates an unscheduled task with null scheduling fields', async ({ tasksApi }) => {
  const input = { title: uniqueTitle('Unscheduled') };

  const response = await createTaskViaApi(tasksApi, input);

  expect(response.status()).toBe(HTTP_STATUS.created);
  expect(await readTaskResponse(response)).toMatchObject({
    title: input.title,
    description: null,
    scheduledDate: null,
    startTime: null,
    endTime: null,
    completed: false,
  });
});

for (const scenario of INCOMPLETE_SCHEDULE_SCENARIOS) {
  test(`accepts an independently scheduled task: ${scenario.name}`, async ({ tasksApi }) => {
    const input = aTaskRequest({
      ...scenario.input,
      description: null,
      scheduledDate: null,
      startTime: null,
      endTime: null,
    });

    const response = await createTaskViaApi(tasksApi, input);
    const task = await readTaskResponse(response);

    expect(task).toMatchObject({
      title: input.title,
      scheduledDate: input.scheduledDate ?? null,
      startTime: input.startTime ?? null,
      endTime: input.endTime ?? null,
      completed: false,
    });
  });
}

test('accepts explicit nulls for every optional field', async ({ tasksApi }) => {
  const response = await createTaskViaApi(tasksApi, {
    ...EXPLICIT_NULL_SCENARIO,
    title: uniqueTitle('Explicit-nulls'),
  });

  expect(response.status()).toBe(HTTP_STATUS.created);
  expect(await readTaskResponse(response)).toMatchObject({
    description: null,
    scheduledDate: null,
    startTime: null,
    endTime: null,
  });
});

test('trims the submitted title before persisting it', async ({ tasksApi }) => {
  const title = uniqueTitle('Trimmed');

  const response = await createTaskViaApi(tasksApi, aTaskRequest({ title: `  ${title}  ` }));

  expect((await readTaskResponse(response)).title).toBe(title);
});
