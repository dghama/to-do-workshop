import { UI_COPY } from '@constants/copy';
import { TIMEOUTS } from '@constants/api';
import { ERROR_CODES } from '@constants/api';
import { aTaskResponse, uniqueTitle } from '@factories/index';
import { expect, test } from '@fixtures/test';
import {
  createTaskViaForm,
  expectFormValidation,
  expectTaskCreated,
  fillTaskForm,
  saveTask,
} from '@steps/index';
import { ApiMock } from '@mocks/api.mock';

test('creates a fully dated task using only the keyboard', async ({ apiMock, createTaskPage }) => {
  const task = aTaskResponse({
    title: uniqueTitle('Browser'),
    description: 'Prepare the release agenda',
    scheduledDate: '2026-11-27',
    startTime: '09:30',
    endTime: '10:30',
  });
  await apiMock.succeedWith(ApiMock.successEnvelope(task));

  await createTaskViaForm(
    createTaskPage,
    {
      title: task.title,
      description: task.description ?? '',
      scheduledDate: task.scheduledDate ?? '',
      startTime: task.startTime ?? '',
      endTime: task.endTime ?? '',
    },
    true,
  );
  await expectTaskCreated(createTaskPage, task);
});

test('creates an unscheduled task while preserving a one-sided start time', async ({
  apiMock,
  createTaskPage,
}) => {
  const task = aTaskResponse({
    title: uniqueTitle('One-sided'),
    description: null,
    scheduledDate: null,
    startTime: '09:30',
    endTime: null,
  });
  await apiMock.succeedWith(ApiMock.successEnvelope(task));

  await createTaskViaForm(createTaskPage, { title: task.title, startTime: '09:30' });
  await expectTaskCreated(createTaskPage, task);
});

test('creates a task with an end time only', async ({ apiMock, createTaskPage }) => {
  const task = aTaskResponse({
    title: uniqueTitle('End-only'),
    scheduledDate: null,
    startTime: null,
    endTime: '17:00',
  });
  await apiMock.succeedWith(ApiMock.successEnvelope(task));

  await createTaskViaForm(createTaskPage, { title: task.title, endTime: '17:00' });
  await expectTaskCreated(createTaskPage, task);
});

test('sends only filled fields and trims the title', async ({ apiMock, createTaskPage }) => {
  const task = aTaskResponse({ title: 'Plan release' });
  let submitted: unknown;
  let headers: Record<string, string> = {};
  await apiMock.captureRequests((body, requestHeaders) => {
    submitted = body;
    headers = requestHeaders;
  }, ApiMock.successEnvelope(task));

  await createTaskViaForm(createTaskPage, { title: '  Plan release  ', startTime: '09:30' });

  expect(submitted).toEqual({ title: 'Plan release', startTime: '09:30' });
  expect(headers['content-type']).toContain('application/json');
  await expectTaskCreated(createTaskPage, task);
});

test('blocks a blank title with a field-associated error and no request', async ({
  apiMock,
  createTaskPage,
}) => {
  let requests = 0;
  await apiMock.captureRequests(() => {
    requests += 1;
  });
  await createTaskPage.open();

  await saveTask(createTaskPage);
  await expectFormValidation(createTaskPage, 'title', UI_COPY.titleError);
  expect(requests).toBe(0);
});

test('blocks an invalid time range and associates the error with the end time', async ({
  apiMock,
  createTaskPage,
}) => {
  let requests = 0;
  await apiMock.captureRequests(() => {
    requests += 1;
  });
  await createTaskViaForm(createTaskPage, {
    title: 'Invalid range',
    startTime: '10:00',
    endTime: '10:00',
  });

  await expectFormValidation(createTaskPage, 'endTime', UI_COPY.endTimeError);
  expect(requests).toBe(0);
});

test('clears a validation error as soon as the field is corrected', async ({ createTaskPage }) => {
  await createTaskPage.open();
  await saveTask(createTaskPage);
  await expectFormValidation(createTaskPage, 'title', UI_COPY.titleError);

  await fillTaskForm(createTaskPage, { title: 'Corrected' });

  await expect(createTaskPage.form.field('title')).not.toHaveAttribute('aria-invalid', 'true');
  await expect(createTaskPage.form.field('title')).not.toHaveAttribute('aria-describedby', /.*/);
});

test('disables repeated submission while the request is in flight', async ({
  apiMock,
  createTaskPage,
}) => {
  const task = aTaskResponse({ title: uniqueTitle('Slow') });
  await apiMock.delay(TIMEOUTS.slowSaveMs, ApiMock.successEnvelope(task));

  await createTaskPage.open();
  await fillTaskForm(createTaskPage, { title: task.title });
  await saveTask(createTaskPage);

  await createTaskPage.form.expectSaving();
  await expectTaskCreated(createTaskPage, task);
});

test('shows a retryable error when the API fails and keeps entered values', async ({
  apiMock,
  createTaskPage,
  page,
}) => {
  const task = aTaskResponse({ title: uniqueTitle('Retry') });
  await apiMock.failThenSucceed(
    {
      error: {
        code: ERROR_CODES.internalServerError,
        message: 'An unexpected error occurred.',
        requestId: 'e2e-request-id',
      },
    },
    ApiMock.successEnvelope(task),
  );

  await createTaskViaForm(createTaskPage, { title: task.title });
  await createTaskPage.form.expectSaveError();
  await createTaskPage.form.expectValues({ title: task.title });

  await saveTask(createTaskPage);
  await expectTaskCreated(createTaskPage, task);
  await expect(createTaskPage.form.success).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('shows the error state when the request cannot reach the API', async ({
  apiMock,
  createTaskPage,
}) => {
  await apiMock.abort();

  await createTaskViaForm(createTaskPage, { title: uniqueTitle('Offline') });

  await createTaskPage.form.expectSaveError();
});

test('shows the error state when the API returns a malformed task', async ({
  apiMock,
  createTaskPage,
}) => {
  await apiMock.succeedWith({ data: { id: 'not-a-uuid' } });

  await createTaskViaForm(createTaskPage, { title: uniqueTitle('Malformed') });

  await createTaskPage.form.expectSaveError();
});

test('renders all optional details in the success confirmation', async ({
  apiMock,
  createTaskPage,
}) => {
  const task = aTaskResponse({
    title: uniqueTitle('Details'),
    description: 'Write the release notes',
    scheduledDate: '2026-11-27',
    startTime: '09:30',
    endTime: '10:30',
  });
  await apiMock.succeedWith(ApiMock.successEnvelope(task));

  await createTaskViaForm(createTaskPage, {
    title: task.title,
    description: task.description ?? '',
    scheduledDate: task.scheduledDate ?? '',
    startTime: task.startTime ?? '',
    endTime: task.endTime ?? '',
  });

  await expectTaskCreated(createTaskPage, task);
  expect(await createTaskPage.form.success.innerText()).toContain('Write the release notes');
});
