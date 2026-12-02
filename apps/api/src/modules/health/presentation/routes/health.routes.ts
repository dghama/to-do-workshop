import { Router } from 'express';
import type { Logger } from 'pino';
import {
  DATABASE_UNAVAILABLE_CODE,
  DATABASE_UNAVAILABLE_MESSAGE,
  HEALTH_ROUTE,
  READINESS_ROUTE,
} from '@modules/health/presentation/constants/health.constants.js';
import type { HealthController } from '@modules/health/presentation/controllers/health.controller.js';
import { sendError, sendSuccess } from '@utils/api-response.js';

export type HealthRouterDependencies = {
  controller: HealthController;
  logger: Logger;
};

export function createHealthRouter({ controller, logger }: HealthRouterDependencies): Router {
  const router = Router();

  router.get(HEALTH_ROUTE, (_request, response) => {
    sendSuccess(response, 200, controller.getLiveness());
  });

  router.get(READINESS_ROUTE, async (_request, response) => {
    try {
      sendSuccess(response, 200, await controller.checkReadiness());
    } catch (error) {
      logger.warn(
        { err: error, requestId: response.locals.requestId },
        'database readiness check failed',
      );
      sendError(response, 503, {
        code: DATABASE_UNAVAILABLE_CODE,
        message: DATABASE_UNAVAILABLE_MESSAGE,
      });
    }
  });

  return router;
}
