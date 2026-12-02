import type { RequestHandler, Response } from 'express';
import { z } from 'zod';
import { ERROR_CODES } from '@constants/api.constants.js';
import { HttpError } from '@errors/http-error.js';

export function validateBody<TBody>(schema: z.ZodType<TBody>): RequestHandler {
  return (request, response, next) => {
    const result = schema.safeParse(request.body);

    if (!result.success) {
      next(
        new HttpError(
          400,
          ERROR_CODES.INVALID_REQUEST_BODY,
          'Request body validation failed.',
          result.error.issues.map((issue) => ({
            path: issue.path.map(String),
            message: issue.message,
          })),
        ),
      );
      return;
    }

    response.locals.validatedBody = result.data;
    next();
  };
}

/** Typed accessor for the body produced by `validateBody`. */
export function getValidatedBody<TBody>(response: Response): TBody {
  return response.locals.validatedBody as TBody;
}
