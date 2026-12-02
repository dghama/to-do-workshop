import {
  READINESS_STATUS_READY,
  ReadinessResponseSchema,
  type ReadinessResponse,
} from '@todo/shared';
import type { DatabaseHealthCheck } from '@modules/health/application/interfaces/database-health-check.js';

export type CheckReadinessUseCase = {
  execute(): Promise<ReadinessResponse>;
};

export function createCheckReadinessUseCase(
  checkDatabase: DatabaseHealthCheck,
): CheckReadinessUseCase {
  return {
    async execute() {
      await checkDatabase();
      return ReadinessResponseSchema.parse({ status: READINESS_STATUS_READY });
    },
  };
}
