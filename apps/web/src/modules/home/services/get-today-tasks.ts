import {
  GetTasksByScheduledDateQuerySchema,
  TASKS_RESOURCE,
  TaskListResponseSchema,
  type TaskListResponse,
} from '@todo/shared';
import { parseWebEnvironment } from '@config/env';
import { ApiError, createApiClient } from '@services/api-client';

export async function getTodayTasks(
  scheduledDate: string,
  signal?: AbortSignal,
): Promise<TaskListResponse> {
  const query = GetTasksByScheduledDateQuerySchema.parse({ scheduledDate });
  const { apiBaseUrl } = parseWebEnvironment(import.meta.env);
  const client = createApiClient(apiBaseUrl);
  const params = new URLSearchParams({ scheduledDate: query.scheduledDate });
  const response = await client.request(
    `${TASKS_RESOURCE}?${params.toString()}`,
    TaskListResponseSchema,
    signal === undefined ? {} : { signal },
  );

  if (response === null) {
    throw new ApiError('The task API returned an empty response.', 500);
  }

  return response;
}
