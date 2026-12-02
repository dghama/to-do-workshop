import type { ErrorRequestHandler } from 'express';
import type { Logger } from 'pino';
import { ERROR_CODES } from '@constants/api.constants.js';
import { HttpError } from '@errors/http-error.js';
import { sendError } from '@utils/api-response.js';

type ErrorDetails = {
  statusCode: number;
  code: string;
  message: string;
  details?: HttpError['details'];
};

function describeError(error: unknown): ErrorDetails {
  if (error instanceof HttpError) {
    return {
      statusCode: error.statusCode,
      code: error.code,
      message: error.message,
      ...(error.details === undefined ? {} : { details: error.details }),
    };
  }

  if (error instanceof SyntaxError && 'body' in error) {
    return {
      statusCode: 400,
      code: ERROR_CODES.INVALID_JSON,
      message: 'The request body contains invalid JSON.',
    };
  }

  return {
    statusCode: 500,
    code: ERROR_CODES.INTERNAL_SERVER_ERROR,
    message: 'An unexpected error occurred.',
  };
}

export function createErrorHandler(logger: Logger): ErrorRequestHandler {
  return (error: unknown, request, response, next) => {
    if (response.headersSent) {
      next(error);
      return;
    }

    const { statusCode, code, message, details } = describeError(error);

    if (statusCode >= 500) {
      logger.error({ err: error, requestId: response.locals.requestId }, 'request failed');
    } else {
      logger.warn({ err: error, requestId: response.locals.requestId }, 'request rejected');
    }

    sendError(response, statusCode, {
      code,
      message,
      ...(details === undefined ? {} : { details }),
    });
  };
}
