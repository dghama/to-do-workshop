import type { z } from 'zod';
import type {
  CreateTaskRequestSchema,
  GetTasksByScheduledDateQuerySchema,
  TaskListResponseSchema,
  TaskSchema,
} from '../schemas/task.schemas.js';

export type CreateTaskRequest = z.infer<typeof CreateTaskRequestSchema>;
export type Task = z.infer<typeof TaskSchema>;
export type CreateTaskResponse = Task;
export type GetTasksByScheduledDateQuery = z.infer<typeof GetTasksByScheduledDateQuerySchema>;
export type TaskListResponse = z.infer<typeof TaskListResponseSchema>;
