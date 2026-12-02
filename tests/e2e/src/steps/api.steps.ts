import { test, type APIResponse } from '@playwright/test';
import type { TasksApiClient } from '@clients/index';
import type { CreateTaskRequest } from '@test-types/api';

export async function createTaskViaApi(
  tasksApi: TasksApiClient,
  task: CreateTaskRequest,
): Promise<APIResponse> {
  return test.step('Create a task through the API', () => tasksApi.create(task));
}
