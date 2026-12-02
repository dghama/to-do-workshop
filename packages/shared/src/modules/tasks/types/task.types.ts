import type { z } from 'zod';
import type { CreateTaskRequestSchema, TaskSchema } from '../schemas/task.schemas.js';

export type CreateTaskRequest = z.infer<typeof CreateTaskRequestSchema>;
export type Task = z.infer<typeof TaskSchema>;
export type CreateTaskResponse = Task;
