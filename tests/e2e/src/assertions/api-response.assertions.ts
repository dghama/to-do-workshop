import { expect, type APIResponse } from '@playwright/test';
import { HEADERS } from '@constants/api';
import type { ApiErrorResponse, ErrorExpectation } from '@test-types/api';
import { errorForField, readApiError, readApiSuccess } from '@utils/index';

export async function expectSuccessEnvelope(response: APIResponse) {
  expect(response.ok()).toBe(true);
  return readApiSuccess(response);
}

export async function expectErrorEnvelope(
  response: APIResponse,
  expectation: ErrorExpectation,
): Promise<ApiErrorResponse> {
  expect(response.ok()).toBe(false);
  const error = await readApiError(response);

  expect(error.error.code).toBe(expectation.code);
  if (expectation.field) {
    const message = errorForField(error, expectation.field);
    expect(message).toBeDefined();
    if (expectation.message) {
      expect(message).toBe(expectation.message);
    }
  }
  return error;
}

export function expectRequestId(response: APIResponse): string {
  const requestId = response.headers()[HEADERS.requestId];
  expect(requestId).toMatch(/^[\w.:-]{1,128}$/);
  return requestId ?? '';
}

export function expectSecurityHeaders(response: APIResponse): void {
  expect(response.headers()[HEADERS.contentTypeOptions]).toBe('nosniff');
  expect(response.headers()['x-powered-by']).toBeUndefined();
}
