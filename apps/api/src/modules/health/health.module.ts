import type { Router } from 'express';
import type { Logger } from 'pino';
import {
  createCheckReadinessUseCase,
  createGetLivenessUseCase,
  type CheckReadinessUseCase,
  type DatabaseHealthCheck,
  type GetLivenessUseCase,
} from '@modules/health/application/index.js';
import { databaseHealthCheck } from '@modules/health/infrastructure/index.js';
import {
  createHealthController,
  type HealthController,
} from '@modules/health/presentation/controllers/health.controller.js';
import { createHealthRouter } from '@modules/health/presentation/routes/health.routes.js';

export type HealthModuleDependencies = {
  checkDatabase?: DatabaseHealthCheck;
  logger: Logger;
};

export type HealthModule = {
  checkDatabase: DatabaseHealthCheck;
  getLiveness: GetLivenessUseCase;
  checkReadiness: CheckReadinessUseCase;
  controller: HealthController;
  router: Router;
};

/** Feature composition root for liveness and database readiness. */
export function createHealthModule(dependencies: HealthModuleDependencies): HealthModule {
  const checkDatabase = dependencies.checkDatabase ?? databaseHealthCheck;
  const getLiveness = createGetLivenessUseCase();
  const checkReadiness = createCheckReadinessUseCase(checkDatabase);
  const controller = createHealthController({ getLiveness, checkReadiness });
  const router = createHealthRouter({ controller, logger: dependencies.logger });

  return { checkDatabase, getLiveness, checkReadiness, controller, router };
}
