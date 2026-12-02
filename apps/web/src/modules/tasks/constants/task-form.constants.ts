import type { TaskFormField, TaskFormValues } from '../types/task-form.types';

export const TASK_FORM_INITIAL_VALUES: TaskFormValues = {
  title: '',
  description: '',
  scheduledDate: '',
  startTime: '',
  endTime: '',
};

export const TASK_FORM_FIELDS: readonly TaskFormField[] = [
  { key: 'title', label: 'Title', type: 'text' },
  { key: 'description', label: 'Description', type: 'textarea' },
  { key: 'scheduledDate', label: 'Scheduled date', type: 'date' },
  { key: 'startTime', label: 'Start time', type: 'time' },
  { key: 'endTime', label: 'End time', type: 'time' },
];

export const TASK_FORM_COPY = {
  eyebrow: 'Task management',
  heading: 'Create a task',
  description: 'Add a title and any details or schedule you need.',
  save: 'Save task',
  saving: 'Saving task…',
  saveError: 'Unable to save the task. Please try again.',
} as const;
