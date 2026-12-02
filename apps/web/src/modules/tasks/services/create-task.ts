import {
  CreateTaskRequestSchema,
  CreateTaskResponseSchema,
  TASKS_RESOURCE,
  type CreateTaskRequest,
  type CreateTaskResponse,
} from '@todo/shared';
import { parseWebEnvironment } from '@config/env';
import { ApiError, createApiClient } from '@services/api-client';

export async function createTask(input: CreateTaskRequest): Promise<CreateTaskResponse> {
  const request = CreateTaskRequestSchema.parse(input);
  const { apiBaseUrl } = parseWebEnvironment(import.meta.env);
  const client = createApiClient(apiBaseUrl);
  const response = await client.request(TASKS_RESOURCE, CreateTaskResponseSchema, {
    method: 'POST',
    body: request,
  });

  if (response === null) {
    throw new ApiError('The task API returned an empty response.', 500);
  }

  return response;
}
