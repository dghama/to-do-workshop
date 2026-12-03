import { expect, test } from '@fixtures/test';
import { WEB_ROUTES } from '@constants/routes';
import { UI_COPY } from '@constants/copy';
import { expectThemeContrast } from '@assertions/a11y.assertions';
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

test("shows today's tasks and reconciled accessible progress", async ({
  homePage,
  apiMock,
  page,
}) => {
  await apiMock.succeedWithTodayTasks({
    data: [
      {
        id: '22222222-2222-4222-8222-222222222222',
        title: 'Completed task',
        description: null,
        scheduledDate: '2026-11-27',
        startTime: null,
        endTime: null,
        completed: true,
        createdAt: '2026-11-26T12:00:00.000Z',
        updatedAt: '2026-11-26T12:00:00.000Z',
      },
      {
        id: '33333333-3333-4333-8333-333333333333',
        title: 'Remaining task',
        description: null,
        scheduledDate: '2026-11-27',
        startTime: null,
        endTime: null,
        completed: false,
        createdAt: '2026-11-26T12:00:00.000Z',
        updatedAt: '2026-11-26T12:00:00.000Z',
      },
    ],
  });

  await homePage.open();
  await homePage.expectReady();

  await expect(page.getByText('50% complete. 1 completed, 1 remaining.')).toBeVisible();
  await expect(page.getByRole('heading', { name: UI_COPY.todayProgress })).toBeVisible();
  await expect(page.getByRole('progressbar', { name: "Today's task completion" })).toHaveAttribute(
    'value',
    '50',
  );
  await expect(page.getByRole('list', { name: UI_COPY.todayTaskList })).toContainText(
    'Completed task',
  );
  await expect(page.getByRole('list', { name: UI_COPY.todayTaskList })).toContainText(
    'Remaining task',
  );

  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: UI_COPY.brand })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: UI_COPY.createTaskLink })).toBeFocused();
  await expectThemeContrast(page);
});

test('shows an empty state without percentage when no tasks match today', async ({
  homePage,
  apiMock,
  page,
}) => {
  await apiMock.succeedWithTodayTasks({ data: [] });

  await homePage.open();

  await expect(page.getByText(UI_COPY.homeEmpty)).toBeVisible();
  await expect(page.getByRole('progressbar')).toHaveCount(0);
});

test('shows a retryable task-load error and recovers', async ({ homePage, apiMock, page }) => {
  await apiMock.failTodayTasks('INTERNAL_SERVER_ERROR', 'An unexpected error occurred.');

  await homePage.open();

  await expect(page.getByRole('alert')).toContainText(UI_COPY.homeError);
  await apiMock.resetTodayTasks();
  await apiMock.succeedWithTodayTasks({ data: [] });
  await page.getByRole('button', { name: UI_COPY.retry }).click();

  await expect(page.getByText(UI_COPY.homeEmpty)).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
});
