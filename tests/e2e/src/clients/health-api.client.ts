import type { APIResponse } from '@playwright/test';
import { API_HEALTH_PATH, API_READINESS_PATH } from '@todo/shared';
import { BaseApiClient } from './base-api.client';

export class HealthApiClient extends BaseApiClient {
  getLiveness(headers?: Record<string, string>): Promise<APIResponse> {
    return this.request.get(this.url(API_HEALTH_PATH), {
      ...(headers === undefined ? {} : { headers }),
    });
  }

  getReadiness(): Promise<APIResponse> {
    return this.request.get(this.url(API_READINESS_PATH));
  }
}
