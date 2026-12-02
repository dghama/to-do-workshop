import { test as base, expect } from '@playwright/test';
import { DocsApiClient, HealthApiClient, TasksApiClient } from '@clients/index';
import { API_BASE_URL } from '@constants/urls';

type ApiFixtures = {
  docsApi: DocsApiClient;
  healthApi: HealthApiClient;
  tasksApi: TasksApiClient;
};

/** API-only fixtures: no browser is started for API scenarios. */
export const test = base.extend<ApiFixtures>({
  docsApi: async ({ request }, use) => {
    await use(new DocsApiClient(request, API_BASE_URL));
  },
  healthApi: async ({ request }, use) => {
    await use(new HealthApiClient(request, API_BASE_URL));
  },
  tasksApi: async ({ request }, use) => {
    await use(new TasksApiClient(request, API_BASE_URL));
  },
});

export { expect };
