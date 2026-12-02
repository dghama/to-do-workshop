import { expect, type Locator, type Page } from '@playwright/test';
import { FIELD_LABELS, UI_COPY } from '@constants/copy';
import type { CreateTaskResponse, TaskFormValues } from '@test-types/api';
import { expectFieldErrorAssociation } from '@assertions/index';

export class TaskFormComponent {
  readonly form: Locator;
  readonly saveButton: Locator;
  readonly success: Locator;

  constructor(private readonly page: Page) {
    this.form = page.getByRole('form', { name: UI_COPY.createTaskHeading });
    this.saveButton = page.getByRole('button', { name: /save task|saving task/i });
    this.success = page.locator('.task-success');
  }

  field(name: keyof TaskFormValues): Locator {
    return this.page.getByLabel(FIELD_LABELS[name]);
  }

  async fill(values: Partial<TaskFormValues>): Promise<void> {
    for (const [key, value] of Object.entries(values)) {
      await this.field(key as keyof TaskFormValues).fill(value);
    }
  }

  async submit(): Promise<void> {
    await this.saveButton.click();
  }

  async submitWithKeyboard(): Promise<void> {
    await this.saveButton.focus();
    await this.page.keyboard.press('Enter');
  }

  async expectSaving(): Promise<void> {
    await expect(this.saveButton).toBeDisabled();
    await expect(this.page.getByRole('status').first()).toContainText(UI_COPY.saving);
  }

  async expectValidationError(field: keyof TaskFormValues, message: string): Promise<void> {
    await expectFieldErrorAssociation(this.field(field), message);
  }

  async expectSaveError(): Promise<void> {
    await expect(this.page.getByRole('alert')).toContainText(UI_COPY.saveError);
  }

  async expectSuccess(task: CreateTaskResponse): Promise<void> {
    await expect(this.success).toContainText(task.title);
    await expect(this.success).toHaveAttribute('role', 'status');
    if (task.scheduledDate) {
      await expect(this.success).toContainText(`Scheduled for ${task.scheduledDate}.`);
    } else {
      await expect(this.success).toContainText(UI_COPY.unscheduled);
    }
    if (task.startTime || task.endTime) {
      await expect(this.success).toContainText(
        `${task.startTime ?? 'No start time'} – ${task.endTime ?? 'No end time'}`,
      );
    }
    if (task.description) {
      await expect(this.success).toContainText(task.description);
    }
  }

  async expectValues(values: Partial<TaskFormValues>): Promise<void> {
    for (const [key, value] of Object.entries(values)) {
      await expect(this.field(key as keyof TaskFormValues)).toHaveValue(value);
    }
  }
}
