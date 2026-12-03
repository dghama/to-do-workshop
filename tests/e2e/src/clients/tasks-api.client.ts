import type { APIResponse } from '@playwright/test';
import { API_TASKS_PATH } from '@todo/shared';
import type { CreateTaskRequest } from '@test-types/api';
import { BaseApiClient } from './base-api.client';

export class TasksApiClient extends BaseApiClient {
  create(task: CreateTaskRequest, headers?: Record<string, string>): Promise<APIResponse> {
    return this.post(API_TASKS_PATH, task, headers);
  }

  listByScheduledDate(scheduledDate: string): Promise<APIResponse> {
    const query = new URLSearchParams({ scheduledDate });
    return this.request.get(this.url(`${API_TASKS_PATH}?${query.toString()}`));
  }

  /** Sends an already-serialised body so malformed JSON cases are expressible.
   * Playwright JSON-serialises string data, so a Buffer preserves the raw bytes. */
  createRaw(body: string, headers: Record<string, string> = {}): Promise<APIResponse> {
    return this.request.post(this.url(API_TASKS_PATH), {
      data: Buffer.from(body),
      headers: { 'Content-Type': 'application/json', ...headers },
    });
  }
}
