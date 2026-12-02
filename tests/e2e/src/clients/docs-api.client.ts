import type { APIResponse } from '@playwright/test';
import { API_DOCS_PATH, OPENAPI_JSON_PATH } from '@todo/shared';
import { BaseApiClient } from './base-api.client';

export class DocsApiClient extends BaseApiClient {
  getOpenApiJson(): Promise<APIResponse> {
    return this.request.get(this.url(OPENAPI_JSON_PATH));
  }

  getSwaggerUi(): Promise<APIResponse> {
    return this.request.get(this.url(API_DOCS_PATH));
  }
}
