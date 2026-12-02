import { ApiMock } from '@mocks/api.mock';
import { CreateTaskPage, HomePage, NotFoundPage } from '@pages/index';
import { expect, test as apiTest } from './api-test';

type BrowserFixtures = {
  apiMock: ApiMock;
  homePage: HomePage;
  createTaskPage: CreateTaskPage;
  notFoundPage: NotFoundPage;
};

/** Browser fixtures build on the API fixtures so every scenario can mix UI
 * and API checks without launching a browser for API-only projects. */
export const test = apiTest.extend<BrowserFixtures>({
  apiMock: async ({ page }, use) => {
    await use(new ApiMock(page));
  },
  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },
  createTaskPage: async ({ page }, use) => {
    await use(new CreateTaskPage(page));
  },
  notFoundPage: async ({ page }, use) => {
    await use(new NotFoundPage(page));
  },
});

export { expect };
