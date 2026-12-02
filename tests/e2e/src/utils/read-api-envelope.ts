import type { APIResponse } from '@playwright/test';
import {
  ApiErrorResponseSchema,
  ApiSuccessResponseSchema,
  CreateTaskResponseSchema,
  HealthResponseSchema,
  ReadinessResponseSchema,
  type ApiErrorResponse,
  type ApiSuccessResponse,
  type CreateTaskResponse,
  type HealthResponse,
  type ReadinessResponse,
} from '@todo/shared';

export async function readApiSuccess(response: APIResponse): Promise<ApiSuccessResponse> {
  return ApiSuccessResponseSchema.parse(await response.json());
}

export async function readApiError(response: APIResponse): Promise<ApiErrorResponse> {
  return ApiErrorResponseSchema.parse(await response.json());
}

export async function readTaskResponse(response: APIResponse): Promise<CreateTaskResponse> {
  return CreateTaskResponseSchema.parse((await readApiSuccess(response)).data);
}

export async function readHealthResponse(response: APIResponse): Promise<HealthResponse> {
  return HealthResponseSchema.parse((await readApiSuccess(response)).data);
}

export async function readReadinessResponse(response: APIResponse): Promise<ReadinessResponse> {
  return ReadinessResponseSchema.parse((await readApiSuccess(response)).data);
}
