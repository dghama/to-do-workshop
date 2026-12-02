import { test } from '@playwright/test';
import type { CreateTaskPage } from '@pages/index';
import type { CreateTaskResponse, TaskFormValues } from '@test-types/api';

export async function fillTaskForm(
  createTaskPage: CreateTaskPage,
  values: Partial<TaskFormValues>,
): Promise<void> {
  await test.step('Fill the task form', () => createTaskPage.form.fill(values));
}

export async function saveTask(createTaskPage: CreateTaskPage, useKeyboard = false): Promise<void> {
  await test.step('Submit the task form', () =>
    useKeyboard ? createTaskPage.form.submitWithKeyboard() : createTaskPage.form.submit());
}

export async function createTaskViaForm(
  createTaskPage: CreateTaskPage,
  values: Partial<TaskFormValues>,
  useKeyboard = false,
): Promise<void> {
  await test.step('Open the create-task page', () => createTaskPage.open());
  await fillTaskForm(createTaskPage, values);
  await saveTask(createTaskPage, useKeyboard);
}

export async function expectTaskCreated(
  createTaskPage: CreateTaskPage,
  task: CreateTaskResponse,
): Promise<void> {
  await test.step('Verify the created task confirmation', () =>
    createTaskPage.form.expectSuccess(task));
}

export async function expectFormValidation(
  createTaskPage: CreateTaskPage,
  field: keyof TaskFormValues,
  message: string,
): Promise<void> {
  await test.step('Verify field-associated validation', () =>
    createTaskPage.form.expectValidationError(field, message));
}
