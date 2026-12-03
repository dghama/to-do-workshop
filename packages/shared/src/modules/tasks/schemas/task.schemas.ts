import { z } from 'zod';
import { TASK_TITLE_MAX_LENGTH } from '@constants/api.constants.js';
import { LocalDateSchema, LocalTimeSchema } from '@schemas/date-time.schemas.js';

export const CreateTaskRequestSchema = z
  .object({
    title: z.string().trim().min(1, 'Enter a task title.').max(TASK_TITLE_MAX_LENGTH),
    description: z.string().nullable().optional(),
    scheduledDate: LocalDateSchema.nullable().optional(),
    startTime: LocalTimeSchema.nullable().optional(),
    endTime: LocalTimeSchema.nullable().optional(),
  })
  .superRefine((task, context) => {
    if (task.startTime && task.endTime && task.endTime <= task.startTime) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endTime'],
        message: 'End time must be later than start time.',
      });
    }
  });

export const TaskSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  description: z.string().nullable(),
  scheduledDate: LocalDateSchema.nullable(),
  startTime: LocalTimeSchema.nullable(),
  endTime: LocalTimeSchema.nullable(),
  completed: z.boolean(),
  createdAt: z.string().datetime({ offset: true }),
  updatedAt: z.string().datetime({ offset: true }),
});

export const CreateTaskResponseSchema = TaskSchema;

export const GetTasksByScheduledDateQuerySchema = z.object({
  scheduledDate: LocalDateSchema,
});

export const TaskListResponseSchema = z.array(TaskSchema);
