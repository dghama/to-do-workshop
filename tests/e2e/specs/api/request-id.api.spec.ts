import { ERROR_CODES, HEADERS, HTTP_STATUS } from '@constants/api';
import { aTaskRequest, uniqueTitle } from '@factories/index';
import { expect, test } from '@fixtures/api-test';
import { expectErrorEnvelope, expectRequestId } from '@assertions/index';

test('propagates a request id on a successful task creation', async ({ tasksApi }) => {
  const response = await tasksApi.create(aTaskRequest(), {
    [HEADERS.requestId]: 'trace-create-123',
  });

  expect(response.status()).toBe(HTTP_STATUS.created);
  expect(response.headers()[HEADERS.requestId]).toBe('trace-create-123');
});

test('includes the request id in a validation error envelope', async ({ tasksApi }) => {
  const response = await tasksApi.create(aTaskRequest({ title: '   ' }), {
    [HEADERS.requestId]: 'trace-invalid-123',
  });

  expect(response.status()).toBe(HTTP_STATUS.badRequest);
  const error = await expectErrorEnvelope(response, { code: ERROR_CODES.invalidRequestBody });
  expect(error.error.requestId).toBe('trace-invalid-123');
  expectRequestId(response);
});

test('generates a request id when the caller omits one', async ({ tasksApi }) => {
  const response = await tasksApi.create(aTaskRequest({ title: uniqueTitle('Trace') }));

  expectRequestId(response);
});
