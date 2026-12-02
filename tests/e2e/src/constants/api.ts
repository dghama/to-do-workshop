export const HTTP_STATUS = {
  ok: 200,
  created: 201,
  noContent: 204,
  badRequest: 400,
  notFound: 404,
  rateLimited: 429,
  serverError: 500,
  serviceUnavailable: 503,
} as const;

export const ERROR_CODES = {
  invalidJson: 'INVALID_JSON',
  invalidRequestBody: 'INVALID_REQUEST_BODY',
  notFound: 'NOT_FOUND',
  internalServerError: 'INTERNAL_SERVER_ERROR',
  databaseUnavailable: 'DATABASE_UNAVAILABLE',
  rateLimited: 'RATE_LIMITED',
} as const;

export const HEADERS = {
  requestId: 'x-request-id',
  contentTypeOptions: 'x-content-type-options',
  contentType: 'content-type',
} as const;

export const TIMEOUTS = {
  slowSaveMs: 1_500,
} as const;
