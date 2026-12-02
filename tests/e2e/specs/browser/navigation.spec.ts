import { expect, test } from '@fixtures/test';
import { WEB_ROUTES } from '@constants/routes';
import { openUnknownPage } from '@steps/index';

test('renders a not-found view for an unknown browser route', async ({ notFoundPage }) => {
  await openUnknownPage(notFoundPage);
});

test('returns from the not-found view to the application', async ({ notFoundPage, homePage }) => {
  await openUnknownPage(notFoundPage);

  await notFoundPage.returnHome();

  await homePage.expectReady();
});

test('deep-links directly to task creation', async ({ createTaskPage }) => {
  await createTaskPage.open();

  await createTaskPage.expectReady();
});

test('keeps the application shell available on every route', async ({
  homePage,
  createTaskPage,
  notFoundPage,
}) => {
  await homePage.open();
  await homePage.shell.expectVisible();

  await createTaskPage.open();
  await createTaskPage.shell.expectVisible();

  await notFoundPage.open();
  await expect(notFoundPage.shell.brandLink).toBeVisible();
  await expect(notFoundPage.shell.brandLink).toHaveAttribute('href', WEB_ROUTES.home);
});
