import { expect, type Page } from '@playwright/test';
import { UI_COPY } from '@constants/copy';
import { WEB_ROUTES } from '@constants/routes';
import { AppShellComponent } from '@components/app-shell.component';

export class HomePage {
  readonly shell: AppShellComponent;

  constructor(private readonly page: Page) {
    this.shell = new AppShellComponent(page);
  }

  async open(): Promise<void> {
    await this.page.goto(WEB_ROUTES.home);
  }

  async expectReady(): Promise<void> {
    await this.shell.expectVisible();
    await expect(this.page.getByRole('heading', { name: UI_COPY.homeHeading })).toBeVisible();
    await expect(this.page.getByText(UI_COPY.homeDescription)).toBeVisible();
    await expect(this.page.getByRole('link', { name: UI_COPY.createTaskLink })).toHaveAttribute(
      'href',
      WEB_ROUTES.createTask,
    );
  }

  async openCreateTask(): Promise<void> {
    await this.page.getByRole('link', { name: UI_COPY.createTaskLink }).click();
  }
}
