import type { CreateTaskResponse } from '@todo/shared';
import { TASK_FORM_INITIAL_VALUES } from '@modules/tasks/constants/task-form.constants';
import type { TaskFormValues } from '@modules/tasks/types/task-form.types';

export const TASK_ID = '36a5d752-d4f9-4c8d-8632-88d875abce50';
export const CREATED_AT = '2026-11-26T12:00:00.000Z';

export function aTaskResponse(overrides: Partial<CreateTaskResponse> = {}): CreateTaskResponse {
  return {
    id: TASK_ID,
    title: 'Plan release',
    description: null,
    scheduledDate: '2026-11-27',
    startTime: '09:30',
    endTime: '10:30',
    completed: false,
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
    ...overrides,
  };
}

export function aTaskFormValues(overrides: Partial<TaskFormValues> = {}): TaskFormValues {
  return { ...TASK_FORM_INITIAL_VALUES, ...overrides };
}
