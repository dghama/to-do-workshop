import { API_PREFIX } from '@todo/shared';
import { ERROR_CODES, HEADERS, HTTP_STATUS } from '@constants/api';
import { expect, test } from '@fixtures/api-test';
import { expectErrorEnvelope, expectRequestId } from '@assertions/index';
import { API_BASE_URL } from '@constants/urls';

test('returns a structured 404 for an unknown API route', async ({ request }) => {
  const response = await test.step('Request an unknown API route', () =>
    request.get(new URL(`${API_PREFIX}/does-not-exist`, API_BASE_URL).toString()));

  expect(response.status()).toBe(HTTP_STATUS.notFound);
  const error = await expectErrorEnvelope(response, { code: ERROR_CODES.notFound });
  expect(error.error.requestId).toBe(response.headers()[HEADERS.requestId]);
  expectRequestId(response);
});
