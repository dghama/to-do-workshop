import {
  API_DOCS_PATH,
  API_DOCS_TITLE,
  API_DOCS_VERSION,
  API_HEALTH_PATH,
  API_READINESS_PATH,
  API_TASKS_PATH,
} from '@todo/shared';
import { HEADERS, HTTP_STATUS } from '@constants/api';
import { expect, test } from '@fixtures/api-test';

test('publishes a machine-readable OpenAPI document for the versioned API', async ({ docsApi }) => {
  const response = await test.step('Request the OpenAPI document', () => docsApi.getOpenApiJson());

  expect(response.status()).toBe(HTTP_STATUS.ok);
  expect(response.headers()[HEADERS.contentType]).toContain('application/json');
  expect(response.headers()['cache-control']).toBe('no-store');

  const document = await response.json();
  expect(document).toMatchObject({
    openapi: '3.0.3',
    info: { title: API_DOCS_TITLE, version: API_DOCS_VERSION },
  });
  expect(Object.keys(document.paths).sort()).toEqual(
    [API_HEALTH_PATH, API_READINESS_PATH, API_TASKS_PATH].sort(),
  );
  expect(
    document.paths[API_TASKS_PATH].post.requestBody.content['application/json'].schema,
  ).toEqual({
    $ref: '#/components/schemas/CreateTaskRequest',
  });
});

test('serves Swagger UI with a docs-scoped content security policy', async ({ docsApi }) => {
  const response = await test.step('Request Swagger UI', () => docsApi.getSwaggerUi());

  expect(response.status()).toBe(HTTP_STATUS.ok);
  expect(response.headers()[HEADERS.contentType]).toContain('text/html');
  expect(response.headers()['x-content-type-options']).toBe('nosniff');
  const html = await response.text();
  expect(html).toContain('<div id="swagger-ui"></div>');
  expect(html).toContain(`href="${API_DOCS_PATH}/swagger-ui.css"`);
  expect(html).toContain(`src="${API_DOCS_PATH}/swagger-ui-bundle.js"`);
  expect(response.headers()['content-security-policy']).toContain(
    "style-src 'self' 'unsafe-inline'",
  );
  expect(response.headers()['content-security-policy']).toContain("script-src 'self'");
});
