import { z } from 'zod';
import {
  API_HEALTH_PATH,
  API_READINESS_PATH,
  API_TASKS_PATH,
  ApiErrorResponseSchema,
  ApiSuccessResponseSchema,
  CreateTaskRequestSchema,
  GetTasksByScheduledDateQuerySchema,
  HealthResponseSchema,
  ReadinessResponseSchema,
  TaskListResponseSchema,
  TaskSchema,
} from '@todo/shared';
import { API_DOCS_DESCRIPTION, API_DOCS_TITLE, API_DOCS_VERSION } from '@docs/constants.js';
import type { OpenApiDocument, OpenApiResponse, OpenApiSchema } from '@docs/openapi.types.js';

function toSchema(schema: z.ZodType, io: 'input' | 'output'): OpenApiSchema {
  return z.toJSONSchema(schema, { io, target: 'openapi-3.0' }) as OpenApiSchema;
}

function ref(schemaName: string): OpenApiSchema {
  return { $ref: `#/components/schemas/${schemaName}` };
}

/** Keeps the shared envelope shape while pointing `data` at a named schema. */
function successEnvelope(dataSchemaName: string, dataSchema: z.ZodType): OpenApiSchema {
  const envelope = toSchema(ApiSuccessResponseSchema.extend({ data: dataSchema }), 'output');
  const properties = envelope.properties as Record<string, OpenApiSchema> | undefined;

  return {
    ...envelope,
    properties: {
      ...(properties ?? {}),
      data: ref(dataSchemaName),
    },
  };
}

function successResponse(description: string, schemaName: string): OpenApiResponse {
  return {
    description,
    content: {
      'application/json': { schema: ref(schemaName) },
    },
  };
}

function errorResponse(description: string): OpenApiResponse {
  return successResponse(description, 'ApiError');
}

/** Generates the live OpenAPI document from the same schemas the API validates at runtime. */
export function createOpenApiDocument(): OpenApiDocument {
  const taskQueryProperties = toSchema(GetTasksByScheduledDateQuerySchema, 'input').properties;
  const scheduledDateSchema = taskQueryProperties?.scheduledDate;
  if (!scheduledDateSchema) {
    throw new Error('The task-list query schema must define scheduledDate.');
  }

  return {
    openapi: '3.0.3',
    info: {
      title: API_DOCS_TITLE,
      version: API_DOCS_VERSION,
      description: API_DOCS_DESCRIPTION,
    },
    tags: [
      { name: 'Health', description: 'Process liveness and database readiness' },
      { name: 'Tasks', description: 'Create tasks and list tasks by scheduled date' },
    ],
    paths: {
      [API_HEALTH_PATH]: {
        get: {
          tags: ['Health'],
          summary: 'Check process liveness',
          operationId: 'getLiveness',
          responses: {
            200: successResponse('The process is serving requests.', 'HealthSuccessEnvelope'),
          },
        },
      },
      [API_READINESS_PATH]: {
        get: {
          tags: ['Health'],
          summary: 'Check database readiness',
          operationId: 'checkReadiness',
          responses: {
            200: successResponse('PostgreSQL is reachable.', 'ReadinessSuccessEnvelope'),
            503: errorResponse('PostgreSQL is unavailable.'),
          },
        },
      },
      [API_TASKS_PATH]: {
        get: {
          tags: ['Tasks'],
          summary: 'List tasks scheduled for a local calendar date',
          description:
            'Returns tasks whose scheduledDate exactly matches the date supplied by the device-local dashboard.',
          operationId: 'listTasksByScheduledDate',
          parameters: [
            {
              name: 'scheduledDate',
              in: 'query',
              required: true,
              description: 'A valid YYYY-MM-DD calendar date derived in the device local timezone.',
              schema: scheduledDateSchema,
            },
          ],
          responses: {
            200: successResponse(
              'Matching tasks, or an empty list when no tasks match.',
              'TaskListSuccessEnvelope',
            ),
            400: errorResponse('The scheduledDate query parameter is missing or invalid.'),
            429: errorResponse('The configured request limit was exceeded.'),
            500: errorResponse('Tasks could not be loaded.'),
          },
        },
        post: {
          tags: ['Tasks'],
          summary: 'Create a task',
          description:
            'When both `startTime` and `endTime` are supplied, `endTime` must be later than `startTime`. Optional values may be omitted or `null`.',
          operationId: 'createTask',
          requestBody: {
            required: true,
            content: {
              'application/json': { schema: ref('CreateTaskRequest') },
            },
          },
          responses: {
            201: successResponse('Task created.', 'TaskSuccessEnvelope'),
            400: errorResponse('The request body failed validation.'),
            429: errorResponse('The configured request limit was exceeded.'),
            500: errorResponse('The task could not be saved.'),
          },
        },
      },
    },
    components: {
      schemas: {
        CreateTaskRequest: {
          ...toSchema(CreateTaskRequestSchema, 'input'),
          description: 'Title is required after trimming and may contain at most 240 characters.',
        },
        Task: toSchema(TaskSchema, 'output'),
        TaskList: toSchema(TaskListResponseSchema, 'output'),
        HealthResponse: toSchema(HealthResponseSchema, 'output'),
        ReadinessResponse: toSchema(ReadinessResponseSchema, 'output'),
        TaskSuccessEnvelope: successEnvelope('Task', TaskSchema),
        TaskListSuccessEnvelope: successEnvelope('TaskList', TaskListResponseSchema),
        HealthSuccessEnvelope: successEnvelope('HealthResponse', HealthResponseSchema),
        ReadinessSuccessEnvelope: successEnvelope('ReadinessResponse', ReadinessResponseSchema),
        ApiError: {
          ...toSchema(ApiErrorResponseSchema, 'output'),
          description: 'Standard API error envelope.',
        },
      },
    },
  };
}
