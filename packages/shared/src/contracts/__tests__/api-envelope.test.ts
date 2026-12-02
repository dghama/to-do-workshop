import {
  ApiErrorResponseSchema,
  ApiSuccessResponseSchema,
  TASK_TITLE_MAX_LENGTH,
} from '@shared/index.js';

describe('API response envelopes', () => {
  it('accepts an opaque data payload', () => {
    expect(ApiSuccessResponseSchema.parse({ data: { title: 'Plan release' } })).toEqual({
      data: { title: 'Plan release' },
    });
  });

  it('accepts error details with a request id', () => {
    const payload = {
      error: {
        code: 'INVALID_REQUEST_BODY',
        message: 'Request body validation failed.',
        requestId: 'request-1',
        details: [{ path: ['title'], message: `Must be at most ${TASK_TITLE_MAX_LENGTH}` }],
      },
    };
    expect(ApiErrorResponseSchema.parse(payload)).toEqual(payload);
  });

  it('rejects a malformed error envelope', () => {
    expect(ApiErrorResponseSchema.safeParse({ error: { code: 'X' } }).success).toBe(false);
  });
});
