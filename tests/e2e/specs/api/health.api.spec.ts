import { HEADERS, HTTP_STATUS } from '@constants/api';
import { expect, test } from '@fixtures/api-test';
import { aHealthResponse, aReadinessResponse } from '@factories/index';
import { expectRequestId, expectSecurityHeaders, expectSuccessEnvelope } from '@assertions/index';
import { readHealthResponse, readReadinessResponse } from '@utils/index';

test('serves API liveness with a standard envelope and headers', async ({ healthApi }) => {
  const response = await test.step('Request API liveness', () => healthApi.getLiveness());

  expect(response.status()).toBe(HTTP_STATUS.ok);
  await expectSuccessEnvelope(response);
  expect(await readHealthResponse(response)).toEqual(aHealthResponse());
  expectRequestId(response);
  expectSecurityHeaders(response);
});

test('propagates a caller-provided request identifier', async ({ healthApi }) => {
  const response = await test.step('Request liveness with a trace id', () =>
    healthApi.getLiveness({ [HEADERS.requestId]: 'trace-e2e-123' }));

  expect(response.headers()[HEADERS.requestId]).toBe('trace-e2e-123');
  expect(await readHealthResponse(response)).toEqual(aHealthResponse());
});

test('reports readiness when the database is reachable', async ({ healthApi }) => {
  const response = await test.step('Request API readiness', () => healthApi.getReadiness());

  expect(response.status()).toBe(HTTP_STATUS.ok);
  expect(await readReadinessResponse(response)).toEqual(aReadinessResponse());
  expectRequestId(response);
});
