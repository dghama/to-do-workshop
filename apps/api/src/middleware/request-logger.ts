import type { RequestHandler } from 'express';
import type { Logger } from 'pino';

export function createRequestLogger(logger: Logger): RequestHandler {
  return (request, response, next) => {
    response.on('finish', () => {
      logger.info(
        {
          method: request.method,
          path: request.path,
          statusCode: response.statusCode,
          requestId: response.locals.requestId,
        },
        'request completed',
      );
    });
    next();
  };
}
