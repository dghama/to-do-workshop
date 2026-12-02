import rateLimit from 'express-rate-limit';
import {
  ERROR_CODES,
  RATE_LIMIT_MAX_REQUESTS,
  RATE_LIMIT_WINDOW_MS,
} from '@constants/api.constants.js';
import { sendError } from '@utils/api-response.js';

export const apiRateLimiter = rateLimit({
  windowMs: RATE_LIMIT_WINDOW_MS,
  limit: RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (_request, response) => {
    sendError(response, 429, {
      code: ERROR_CODES.RATE_LIMITED,
      message: 'Too many requests. Try again later.',
    });
  },
});
