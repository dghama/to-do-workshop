import type { HealthResponse, ReadinessResponse } from '@todo/shared';
import type {
  CheckReadinessUseCase,
  GetLivenessUseCase,
} from '@modules/health/application/index.js';

export type HealthController = {
  getLiveness(): HealthResponse;
  checkReadiness(): Promise<ReadinessResponse>;
};

export function createHealthController({
  getLiveness,
  checkReadiness,
}: {
  getLiveness: GetLivenessUseCase;
  checkReadiness: CheckReadinessUseCase;
}): HealthController {
  return {
    getLiveness() {
      return getLiveness.execute();
    },
    async checkReadiness() {
      return checkReadiness.execute();
    },
  };
}
