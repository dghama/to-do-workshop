import type { CreateTaskRequest, Task } from '@modules/tasks/index.js';

export function aCreateTaskRequest(overrides: Partial<CreateTaskRequest> = {}): CreateTaskRequest {
  return {
    title: 'Plan release',
    ...overrides,
  };
}

export function aTaskResponse(overrides: Partial<Task> = {}): Task {
  return {
    id: '36a5d752-d4f9-4c8d-8632-88d875abce50',
    title: 'Plan release',
    description: null,
    scheduledDate: null,
    startTime: null,
    endTime: null,
    completed: false,
    createdAt: '2026-11-26T12:00:00.000Z',
    updatedAt: '2026-11-26T12:00:00.000Z',
    ...overrides,
  };
}
