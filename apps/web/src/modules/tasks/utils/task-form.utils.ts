import { TASK_FORM_FIELDS } from '../constants/task-form.constants';
import type { TaskFormErrors, TaskFormValues } from '../types/task-form.types';
import type { ZodError } from 'zod';

const formFieldNames = new Set<string>(TASK_FORM_FIELDS.map((field) => field.key));

/** Converts raw form strings into a request payload, omitting empty optional values. */
export function toTaskRequestPayload(values: TaskFormValues): Record<string, string> {
  const payload: Record<string, string> = { title: values.title };

  for (const field of TASK_FORM_FIELDS) {
    const value = values[field.key];
    if (field.key !== 'title' && value) {
      payload[field.key] = value;
    }
  }

  return payload;
}

/** Maps Zod issues to accessible, field-associated form errors. */
export function toTaskFormErrors(error: ZodError): TaskFormErrors {
  const errors: TaskFormErrors = {};

  for (const issue of error.issues) {
    const field = issue.path[0];
    if (typeof field === 'string' && formFieldNames.has(field)) {
      const key = field as keyof TaskFormValues;
      errors[key] ??= issue.message;
    }
  }

  return errors;
}
