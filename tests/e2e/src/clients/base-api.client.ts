import type { APIRequestContext, APIResponse } from '@playwright/test';
import { API_BASE_URL } from '@constants/urls';

/** Shared URL building and JSON helpers for all API clients. */
export abstract class BaseApiClient {
  constructor(
    protected readonly request: APIRequestContext,
    protected readonly baseUrl: string = API_BASE_URL,
  ) {}

  protected url(path: string): string {
    return new URL(path, this.baseUrl).toString();
  }

  protected post(
    path: string,
    data: unknown,
    headers?: Record<string, string>,
  ): Promise<APIResponse> {
    return this.request.post(this.url(path), {
      data,
      ...(headers === undefined ? {} : { headers }),
    });
  }
}
