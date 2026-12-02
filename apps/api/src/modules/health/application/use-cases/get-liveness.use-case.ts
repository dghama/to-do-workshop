import {
  HEALTH_SERVICE_NAME,
  HEALTH_STATUS_OK,
  HealthResponseSchema,
  type HealthResponse,
} from '@todo/shared';

export type GetLivenessUseCase = {
  execute(): HealthResponse;
};

export function createGetLivenessUseCase(): GetLivenessUseCase {
  return {
    execute() {
      return HealthResponseSchema.parse({
        status: HEALTH_STATUS_OK,
        service: HEALTH_SERVICE_NAME,
      });
    },
  };
}
