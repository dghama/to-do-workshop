import type { RequestHandler, Response } from 'express';
import {
  CreateTaskDtoSchema,
  type CreateTaskDto,
} from '@modules/tasks/application/dtos/create-task.dto.js';
import { getValidatedBody, validateBody } from '@middleware/validate-body.js';

export const validateCreateTaskBody: RequestHandler = validateBody(CreateTaskDtoSchema);

export function getCreateTaskBody(response: Response): CreateTaskDto {
  return getValidatedBody<CreateTaskDto>(response);
}
