import { API_HEALTH_PATH, API_READINESS_PATH, API_TASKS_PATH } from '@todo/shared';
import { createOpenApiDocument } from '@docs/openapi-document.js';

describe('OpenAPI document', () => {
  const document = createOpenApiDocument();

  it('documents every versioned API route with OpenAPI 3.0', () => {
    expect(document.openapi).toBe('3.0.3');
    expect(Object.keys(document.paths).sort()).toEqual(
      [API_HEALTH_PATH, API_READINESS_PATH, API_TASKS_PATH].sort(),
    );
  });

  it('derives the create-task request schema from the shared Zod contract', () => {
    expect(document.components.schemas.CreateTaskRequest).toMatchObject({
      type: 'object',
      required: ['title'],
      properties: {
        title: { type: 'string', minLength: 1, maxLength: 240 },
        scheduledDate: { type: 'string', nullable: true },
      },
    });
  });

  it('points task responses at generated envelope schemas', () => {
    const listTasks = document.paths[API_TASKS_PATH]?.get;
    const createTask = document.paths[API_TASKS_PATH]?.post;

    expect(listTasks?.parameters).toEqual([
      expect.objectContaining({
        name: 'scheduledDate',
        in: 'query',
        required: true,
      }),
    ]);
    expect(listTasks?.responses['200']?.content?.['application/json']?.schema).toEqual({
      $ref: '#/components/schemas/TaskListSuccessEnvelope',
    });
    expect(document.components.schemas.TaskListSuccessEnvelope).toMatchObject({
      type: 'object',
      required: ['data'],
      properties: { data: { $ref: '#/components/schemas/TaskList' } },
    });
    expect(createTask?.requestBody?.content['application/json']?.schema).toEqual({
      $ref: '#/components/schemas/CreateTaskRequest',
    });
    expect(createTask?.responses['201']?.content?.['application/json']?.schema).toEqual({
      $ref: '#/components/schemas/TaskSuccessEnvelope',
    });
    expect(document.components.schemas.TaskSuccessEnvelope).toMatchObject({
      type: 'object',
      required: ['data'],
      properties: { data: { $ref: '#/components/schemas/Task' } },
    });
  });

  it('describes validation, rate limiting, and readiness errors', () => {
    expect(document.paths[API_TASKS_PATH]?.get?.responses['400']).toBeDefined();
    expect(document.paths[API_TASKS_PATH]?.post?.responses['400']).toBeDefined();
    expect(document.paths[API_TASKS_PATH]?.post?.responses['429']).toBeDefined();
    expect(document.paths[API_READINESS_PATH]?.get?.responses['503']).toBeDefined();
    expect(document.components.schemas.ApiError).toMatchObject({
      required: ['error'],
    });
  });
});
