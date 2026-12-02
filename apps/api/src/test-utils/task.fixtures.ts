import type { CreateTaskRequest, Task } from '@todo/shared';
import { TaskEntity, type TaskEntityProps } from '@modules/tasks/domain/entities/task.entity.js';

export const TASK_ID = '36a5d752-d4f9-4c8d-8632-88d875abce50';
export const CREATED_AT = '2026-11-26T12:00:00.000Z';

export function aTask(overrides: Partial<Task> = {}): Task {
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

export function aTaskEntity(overrides: Partial<TaskEntityProps> = {}): TaskEntity {
  return TaskEntity.rehydrate({ ...aTask(), ...overrides });
}

export function aCreateTaskRequest(overrides: Partial<CreateTaskRequest> = {}): CreateTaskRequest {
  return { title: 'Plan release', ...overrides };
}
