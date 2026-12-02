import type { HealthResponse, ReadinessResponse } from '@test-types/api';

export function aHealthResponse(): HealthResponse {
  return { status: 'ok', service: 'api' };
}

export function aReadinessResponse(): ReadinessResponse {
  return { status: 'ready' };
}
