import { CreateTaskRequestSchema, type CreateTaskRequest } from '@todo/shared';

/** Application boundary for create-task input; the schema is the shared transport contract. */
export const CreateTaskDtoSchema = CreateTaskRequestSchema;
export type CreateTaskDto = CreateTaskRequest;
