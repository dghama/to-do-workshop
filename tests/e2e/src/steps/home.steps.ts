import { test } from '@playwright/test';
import type { CreateTaskPage, HomePage, NotFoundPage } from '@pages/index';

export async function openWorkshopHome(homePage: HomePage): Promise<void> {
  await test.step('Open the workshop home page', () => homePage.open());
  await test.step('Verify the application shell', () => homePage.expectReady());
}

export async function navigateToCreateTask(
  homePage: HomePage,
  createTaskPage: CreateTaskPage,
): Promise<void> {
  await openWorkshopHome(homePage);
  await test.step('Follow the create-task link', () => homePage.openCreateTask());
  await test.step('Verify the create-task route', () => createTaskPage.expectReady());
}

export async function openUnknownPage(notFoundPage: NotFoundPage): Promise<void> {
  await test.step('Open an unknown browser route', () => notFoundPage.open());
  await test.step('Verify the not-found view', () => notFoundPage.expectReady());
}
