import { expect, test } from '@fixtures/test';
import { WEB_ROUTES } from '@constants/routes';
import { navigateToCreateTask, openWorkshopHome } from '@steps/index';

test('serves the application shell on the home route', async ({ homePage }) => {
  await openWorkshopHome(homePage);
});

test('navigates from the home page to task creation', async ({
  homePage,
  createTaskPage,
  page,
}) => {
  await navigateToCreateTask(homePage, createTaskPage);

  await expect(page).toHaveURL(new RegExp(`${WEB_ROUTES.createTask}$`));
});

test('returns to the home page through the brand link', async ({ homePage, createTaskPage }) => {
  await navigateToCreateTask(homePage, createTaskPage);

  await createTaskPage.shell.returnHome();
  await openWorkshopHome(homePage);
});
