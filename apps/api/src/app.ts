import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import type { Logger } from 'pino';
import { API_PREFIX } from '@todo/shared';
import { getApiEnvironment } from '@config/env.js';
import { JSON_BODY_LIMIT } from '@constants/api.constants.js';
import { API_DOCS_PATH, createDocsRouter, docsSecurityMiddleware } from '@docs/index.js';
import { createLogger } from '@logging/logger.js';
import { createErrorHandler } from '@middleware/error-handler.js';
import { notFoundHandler } from '@middleware/not-found.js';
import { createRequestLogger } from '@middleware/request-logger.js';
import { requestIdMiddleware } from '@middleware/request-id.js';
import { apiRateLimiter } from '@middleware/rate-limit.js';
import { createHealthModule } from '@modules/health/index.js';
import {
  createTasksModule,
  type CreateTaskUseCase,
  type ListTasksByDateUseCase,
} from '@modules/tasks/index.js';

export type AppDependencies = {
  logger?: Logger;
  checkDatabase?: () => Promise<void>;
  createTaskUseCase?: CreateTaskUseCase;
  listTasksByDateUseCase?: ListTasksByDateUseCase;
  now?: () => Date;
  generateId?: () => string;
  docsEnabled?: boolean;
};

/** Composition root: wires middleware and feature modules, owns no business logic. */
export function createApp(dependencies: AppDependencies = {}): Express {
  const environment = getApiEnvironment();
  const logger = dependencies.logger ?? createLogger();
  const healthModule = createHealthModule({
    ...(dependencies.checkDatabase ? { checkDatabase: dependencies.checkDatabase } : {}),
    logger,
  });
  const tasksModule = createTasksModule({
    ...(dependencies.createTaskUseCase
      ? { createTaskUseCase: dependencies.createTaskUseCase }
      : {}),
    ...(dependencies.listTasksByDateUseCase
      ? { listTasksByDateUseCase: dependencies.listTasksByDateUseCase }
      : {}),
    ...(dependencies.now ? { now: dependencies.now } : {}),
    ...(dependencies.generateId ? { generateId: dependencies.generateId } : {}),
  });

  const app = express();

  app.disable('x-powered-by');
  app.use(requestIdMiddleware);
  app.use(createRequestLogger(logger));
  app.use(helmet());
  app.use(cors({ origin: environment.WEB_ORIGIN }));
  // Accept any syntactically valid JSON value so Zod owns shape validation.
  // Without strict:false, body-parser rejects primitives such as `null` as
  // INVALID_JSON even though they are valid JSON with an invalid shape.
  app.use(express.json({ limit: JSON_BODY_LIMIT, strict: false }));

  const docsEnabled = dependencies.docsEnabled ?? environment.API_DOCS_ENABLED;
  if (docsEnabled) {
    app.use(API_DOCS_PATH, docsSecurityMiddleware, createDocsRouter());
  }

  app.use(API_PREFIX, apiRateLimiter);

  app.use(API_PREFIX, healthModule.router);
  app.use(API_PREFIX, tasksModule.router);

  app.use(notFoundHandler);
  app.use(createErrorHandler(logger));

  return app;
}
