import { expect, type Page } from '@playwright/test';
import { UI_COPY } from '@constants/copy';
import { WEB_ROUTES } from '@constants/routes';
import { AppShellComponent, TaskFormComponent } from '@components/index';

export class CreateTaskPage {
  readonly shell: AppShellComponent;
  readonly form: TaskFormComponent;

  constructor(private readonly page: Page) {
    this.shell = new AppShellComponent(page);
    this.form = new TaskFormComponent(page);
  }

  async open(): Promise<void> {
    await this.page.goto(WEB_ROUTES.createTask);
  }

  async expectReady(): Promise<void> {
    await this.shell.expectVisible();
    await expect(this.page.getByRole('heading', { name: UI_COPY.createTaskHeading })).toBeVisible();
    await expect(this.form.form).toBeVisible();
    await expect(this.form.saveButton).toBeEnabled();
  }
}
