import { ERROR_CODES, HTTP_STATUS } from '@constants/api';
import { DATE_SCENARIOS, INVALID_RANGE_SCENARIOS, TIME_SCENARIOS } from '@data/task-testdata';
import { aTaskRequest, uniqueTitle } from '@factories/index';
import { expect, test } from '@fixtures/api-test';
import { expectErrorEnvelope, expectRequestId } from '@assertions/index';

for (const [name, title] of [
  ['an empty title', ''],
  ['a whitespace-only title', '   '],
  ['a tab-only title', '\t'],
] as const) {
  test(`rejects ${name}`, async ({ tasksApi }) => {
    const response = await tasksApi.create(aTaskRequest({ title }));

    expect(response.status()).toBe(HTTP_STATUS.badRequest);
    const error = await expectErrorEnvelope(response, {
      code: ERROR_CODES.invalidRequestBody,
      field: 'title',
    });
    expect(error.error.details?.length).toBeGreaterThan(0);
    expectRequestId(response);
  });
}

test('rejects a title longer than 240 characters', async ({ tasksApi }) => {
  const response = await tasksApi.create(aTaskRequest({ title: 'x'.repeat(241) }));

  expect(response.status()).toBe(HTTP_STATUS.badRequest);
  await expectErrorEnvelope(response, {
    code: ERROR_CODES.invalidRequestBody,
    field: 'title',
  });
});

for (const scenario of INVALID_RANGE_SCENARIOS) {
  test(`rejects an invalid time range: ${scenario.name}`, async ({ tasksApi }) => {
    const response = await tasksApi.create(aTaskRequest({ ...scenario }));

    expect(response.status()).toBe(HTTP_STATUS.badRequest);
    await expectErrorEnvelope(response, {
      code: ERROR_CODES.invalidRequestBody,
      field: 'endTime',
      message: 'End time must be later than start time.',
    });
  });
}

for (const scenario of DATE_SCENARIOS) {
  test(`rejects an invalid scheduled date: ${scenario.name}`, async ({ tasksApi }) => {
    const response = await tasksApi.create(aTaskRequest({ scheduledDate: scenario.value }));

    expect(response.status()).toBe(HTTP_STATUS.badRequest);
    await expectErrorEnvelope(response, {
      code: ERROR_CODES.invalidRequestBody,
      field: 'scheduledDate',
    });
  });
}

for (const scenario of TIME_SCENARIOS) {
  test(`rejects an invalid time: ${scenario.name}`, async ({ tasksApi }) => {
    const response = await tasksApi.create(aTaskRequest({ startTime: scenario.value }));

    expect(response.status()).toBe(HTTP_STATUS.badRequest);
    await expectErrorEnvelope(response, {
      code: ERROR_CODES.invalidRequestBody,
      field: 'startTime',
    });
  });
}

test('rejects a body that is not an object', async ({ tasksApi }) => {
  const response = await tasksApi.createRaw('[]');

  expect(response.status()).toBe(HTTP_STATUS.badRequest);
  await expectErrorEnvelope(response, { code: ERROR_CODES.invalidRequestBody });
});

test('rejects a missing title', async ({ tasksApi }) => {
  const response = await tasksApi.createRaw(JSON.stringify({ description: uniqueTitle() }));

  expect(response.status()).toBe(HTTP_STATUS.badRequest);
  await expectErrorEnvelope(response, {
    code: ERROR_CODES.invalidRequestBody,
    field: 'title',
  });
});
