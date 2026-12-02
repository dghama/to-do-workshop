import { ERROR_CODES, HTTP_STATUS } from '@constants/api';
import { expect, test } from '@fixtures/api-test';
import { expectErrorEnvelope } from '@assertions/index';

test('rejects malformed JSON with a safe error envelope', async ({ tasksApi }) => {
  const response = await tasksApi.createRaw('{"title":');

  expect(response.status()).toBe(HTTP_STATUS.badRequest);
  const error = await expectErrorEnvelope(response, { code: ERROR_CODES.invalidJson });
  expect(error.error.message).not.toContain('Unexpected token');
});

test('rejects a JSON null body', async ({ tasksApi }) => {
  const response = await tasksApi.createRaw('null');

  expect(response.status()).toBe(HTTP_STATUS.badRequest);
  await expectErrorEnvelope(response, { code: ERROR_CODES.invalidRequestBody });
});

test('rejects a non-JSON content type', async ({ tasksApi }) => {
  const response = await tasksApi.createRaw(JSON.stringify({ title: 'Ignored' }), {
    'Content-Type': 'text/plain',
  });

  expect(response.status()).toBe(HTTP_STATUS.badRequest);
  await expectErrorEnvelope(response, { code: ERROR_CODES.invalidRequestBody });
});
