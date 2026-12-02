import { expect, type Locator, type Page } from '@playwright/test';
import { FIELD_LABELS, UI_COPY } from '@constants/copy';

/** WCAG contrast ratio for two hexadecimal colours. */
export function contrastRatio(foreground: string, background: string): number {
  const luminance = (color: string) => {
    const channels = [1, 3, 5].map((offset) => {
      const channel = Number.parseInt(color.slice(offset, offset + 2), 16) / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!;
  };
  const [lighter, darker] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (lighter! + 0.05) / (darker! + 0.05);
}

export async function expectThemeContrast(page: Page): Promise<void> {
  const palette = await page.evaluate(() => {
    const styles = getComputedStyle(globalThis.document.documentElement);
    return {
      surface: styles.getPropertyValue('--color-surface').trim(),
      muted: styles.getPropertyValue('--color-muted').trim(),
      danger: styles.getPropertyValue('--color-danger').trim(),
      primary: styles.getPropertyValue('--color-brand-strong').trim(),
    };
  });

  expect(contrastRatio(palette.muted, palette.surface)).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio(palette.danger, palette.surface)).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio('#ffffff', palette.primary)).toBeGreaterThanOrEqual(4.5);
}

export async function expectFieldErrorAssociation(field: Locator, message: string): Promise<void> {
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  const errorId = await field.getAttribute('aria-describedby');
  expect(errorId).toBeTruthy();
  const error = field.page().locator(`#${errorId}`);
  await expect(error).toHaveAttribute('role', 'alert');
  await expect(error).toContainText(message);
}

export async function expectAccessibleForm(page: Page): Promise<void> {
  for (const label of Object.values(FIELD_LABELS)) {
    await expect(page.getByLabel(label)).toBeVisible();
  }
  await expect(page.getByRole('form', { name: UI_COPY.createTaskHeading })).toBeVisible();
}
