import type { Response } from 'express';
import {
  ApiErrorResponseSchema,
  ApiSuccessResponseSchema,
  type ApiErrorResponse,
  type ApiSuccessResponse,
} from '@todo/shared';
import type { ValidationIssue } from '@errors/http-error.js';

export type ErrorPayload = {
  code: string;
  message: string;
  requestId?: string;
  details?: ValidationIssue[];
};

/** Single place that builds contract-valid response envelopes. */
export function createSuccessPayload<T>(data: T): ApiSuccessResponse {
  return ApiSuccessResponseSchema.parse({ data });
}

export function createErrorPayload({
  code,
  message,
  requestId,
  details,
}: ErrorPayload): ApiErrorResponse {
  return ApiErrorResponseSchema.parse({
    error: {
      code,
      message,
      ...(requestId === undefined ? {} : { requestId }),
      ...(details === undefined ? {} : { details }),
    },
  });
}

export function sendSuccess<T>(response: Response, statusCode: number, data: T): void {
  response.status(statusCode).json(createSuccessPayload(data));
}

export function sendError(response: Response, statusCode: number, error: ErrorPayload): void {
  response
    .status(statusCode)
    .json(createErrorPayload({ ...error, requestId: response.locals.requestId }));
}
