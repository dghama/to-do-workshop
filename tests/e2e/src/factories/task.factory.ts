import { randomUUID } from 'node:crypto';
import type { CreateTaskRequest, CreateTaskResponse, TaskFormValues } from '@test-types/api';

export const TASK_ID = '36a5d752-d4f9-4c8d-8632-88d875abce50';
export const CREATED_AT = '2026-11-26T12:00:00.000Z';

export function uniqueTitle(prefix = 'SCRUM-16'): string {
  return `${prefix} ${randomUUID()}`;
}

export function aTaskRequest(overrides: Partial<CreateTaskRequest> = {}): CreateTaskRequest {
  return {
    title: uniqueTitle(),
    description: 'Coordinate the release',
    scheduledDate: '2026-11-27',
    startTime: '09:30',
    endTime: '10:30',
    ...overrides,
  };
}

export function aTaskResponse(overrides: Partial<CreateTaskResponse> = {}): CreateTaskResponse {
  return {
    id: TASK_ID,
    title: 'Plan release',
    description: null,
    scheduledDate: null,
    startTime: null,
    endTime: null,
    completed: false,
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
    ...overrides,
  };
}

export function aTaskFormValues(overrides: Partial<TaskFormValues> = {}): TaskFormValues {
  return {
    title: 'Plan release',
    description: '',
    scheduledDate: '',
    startTime: '',
    endTime: '',
    ...overrides,
  };
}
