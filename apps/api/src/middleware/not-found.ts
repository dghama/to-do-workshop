import type { RequestHandler } from 'express';
import { ERROR_CODES } from '@constants/api.constants.js';
import { HttpError } from '@errors/http-error.js';

export const notFoundHandler: RequestHandler = (_request, _response, next) => {
  next(new HttpError(404, ERROR_CODES.NOT_FOUND, 'The requested resource was not found.'));
};
