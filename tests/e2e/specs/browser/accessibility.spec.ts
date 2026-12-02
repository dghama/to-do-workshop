import { expect, test } from '@fixtures/test';
import { UI_COPY } from '@constants/copy';
import { expectAccessibleForm, expectThemeContrast } from '@assertions/index';

test('exposes every task field with a programmatic label', async ({ createTaskPage, page }) => {
  await createTaskPage.open();

  await expectAccessibleForm(page);
});

test('supports keyboard navigation from the header to the form', async ({
  createTaskPage,
  page,
}) => {
  await createTaskPage.open();

  await page.keyboard.press('Tab');
  await expect(createTaskPage.shell.brandLink).toBeFocused();

  await page.keyboard.press('Tab');
  await expect(createTaskPage.form.field('title')).toBeFocused();
  await expect(createTaskPage.form.saveButton).toBeVisible();
});

test('associates validation feedback with the invalid control', async ({ createTaskPage }) => {
  await createTaskPage.open();
  await createTaskPage.form.saveButton.click();

  await createTaskPage.form.expectValidationError('title', UI_COPY.titleError);
});

test('uses theme colours with sufficient contrast', async ({ createTaskPage, page }) => {
  await createTaskPage.open();

  await expectThemeContrast(page);
});
