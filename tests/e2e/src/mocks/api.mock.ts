import type { Page, Route } from '@playwright/test';
import { API_TASKS_PATH } from '@todo/shared';
import { HEADERS, HTTP_STATUS } from '@constants/api';

const TASK_CREATION_GLOB = `**${API_TASKS_PATH}`;

/** Controls the task-creation endpoint from browser scenarios, including
 * success, structured failures, network failures and slow responses. */
export class ApiMock {
  constructor(private readonly page: Page) {}

  private routeTaskCreation(handler: (route: Route) => Promise<void>): Promise<unknown> {
    return this.page.route(TASK_CREATION_GLOB, handler);
  }

  async succeedWith(body: unknown, status: number = HTTP_STATUS.created): Promise<void> {
    await this.routeTaskCreation((route) =>
      route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) }),
    );
  }

  async failWith(code: string, message: string, status = HTTP_STATUS.serverError): Promise<void> {
    await this.succeedWith(
      {
        error: {
          code,
          message,
          requestId: 'e2e-request-id',
        },
      },
      status,
    );
  }

  async abort(): Promise<void> {
    await this.routeTaskCreation((route) => route.abort('failed'));
  }

  async delay(milliseconds: number, body: unknown): Promise<void> {
    await this.routeTaskCreation(async (route) => {
      await new Promise((resolve) => setTimeout(resolve, milliseconds));
      await route.fulfill({
        status: HTTP_STATUS.created,
        contentType: 'application/json',
        body: JSON.stringify(body),
      });
    });
  }

  async captureRequests(
    handler: (body: unknown, headers: Record<string, string>) => void,
    responseBody: unknown = {},
  ): Promise<void> {
    await this.routeTaskCreation(async (route) => {
      handler(route.request().postDataJSON(), route.request().headers());
      await route.fulfill({
        status: HTTP_STATUS.created,
        contentType: 'application/json',
        body: JSON.stringify(responseBody),
      });
    });
  }

  async failThenSucceed(
    failureBody: unknown,
    successBody: unknown,
    failureStatus = HTTP_STATUS.serverError,
  ): Promise<void> {
    let attempts = 0;
    await this.routeTaskCreation(async (route) => {
      attempts += 1;
      const failed = attempts === 1;
      await route.fulfill({
        status: failed ? failureStatus : HTTP_STATUS.created,
        contentType: 'application/json',
        body: JSON.stringify(failed ? failureBody : successBody),
      });
    });
  }

  async reset(): Promise<void> {
    await this.page.unroute(TASK_CREATION_GLOB);
  }

  static successEnvelope(data: unknown): { data: unknown } {
    return { data };
  }

  static requestIdHeader(value: string): Record<string, string> {
    return { [HEADERS.requestId]: value };
  }
}
