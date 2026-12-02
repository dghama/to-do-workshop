import { expect, type Page } from '@playwright/test';
import { UI_COPY } from '@constants/copy';
import { WEB_ROUTES } from '@constants/routes';
import { AppShellComponent } from '@components/app-shell.component';

export class NotFoundPage {
  readonly shell: AppShellComponent;

  constructor(private readonly page: Page) {
    this.shell = new AppShellComponent(page);
  }

  async open(): Promise<void> {
    await this.page.goto(WEB_ROUTES.unknown);
  }

  async expectReady(): Promise<void> {
    await expect(this.page.getByRole('heading', { name: UI_COPY.notFoundHeading })).toBeVisible();
    await expect(this.page.getByRole('link', { name: UI_COPY.returnLink })).toHaveAttribute(
      'href',
      WEB_ROUTES.home,
    );
  }

  async returnHome(): Promise<void> {
    await this.page.getByRole('link', { name: UI_COPY.returnLink }).click();
  }
}
