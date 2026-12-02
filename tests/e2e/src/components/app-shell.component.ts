import { expect, type Locator, type Page } from '@playwright/test';
import { UI_COPY } from '@constants/copy';

export class AppShellComponent {
  readonly brandLink: Locator;

  constructor(private readonly page: Page) {
    this.brandLink = page.getByRole('link', { name: UI_COPY.brand });
  }

  async expectVisible(): Promise<void> {
    await expect(this.brandLink).toBeVisible();
    await expect(this.page.locator('#main-content')).toBeVisible();
  }

  async returnHome(): Promise<void> {
    await this.brandLink.click();
  }
}
