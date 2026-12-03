import type { RequestHandler, Response } from 'express';
import {
  GetTasksByScheduledDateQuerySchema,
  type GetTasksByScheduledDateQuery,
} from '@todo/shared';
import { ERROR_CODES } from '@constants/api.constants.js';
import { HttpError } from '@errors/http-error.js';

export const validateListTasksByDateQuery: RequestHandler = (request, response, next) => {
  const result = GetTasksByScheduledDateQuerySchema.safeParse(request.query);

  if (!result.success) {
    next(
      new HttpError(
        400,
        ERROR_CODES.INVALID_REQUEST_QUERY,
        'Request query validation failed.',
        result.error.issues.map((issue) => ({
          path: issue.path.map(String),
          message: issue.message,
        })),
      ),
    );
    return;
  }

  response.locals.validatedQuery = result.data;
  next();
};

export function getListTasksByDateQuery(response: Response): GetTasksByScheduledDateQuery {
  return response.locals.validatedQuery as GetTasksByScheduledDateQuery;
}
