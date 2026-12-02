import type {
  ApiErrorResponse,
  ApiSuccessResponse,
  CreateTaskRequest,
  CreateTaskResponse,
  HealthResponse,
  ReadinessResponse,
  Task,
} from '@todo/shared';

export type {
  ApiErrorResponse,
  ApiSuccessResponse,
  CreateTaskRequest,
  CreateTaskResponse,
  HealthResponse,
  ReadinessResponse,
  Task,
};

/** Raw form values before shared-contract validation. */
export type TaskFormValues = {
  title: string;
  description: string;
  scheduledDate: string;
  startTime: string;
  endTime: string;
};

export type ErrorExpectation = {
  code: string;
  field?: string;
  message?: string;
};
