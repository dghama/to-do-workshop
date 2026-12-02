import request from 'supertest';
import { API_DOCS_PATH, API_DOCS_TITLE, OPENAPI_JSON_PATH } from '@docs/constants.js';
import { createTestApp } from '@test-utils/app.js';

describe('API documentation routes', () => {
  it('serves the generated OpenAPI document as JSON', async () => {
    const response = await request(createTestApp()).get(OPENAPI_JSON_PATH);

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/application\/json/);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body).toMatchObject({
      openapi: '3.0.3',
      info: { title: API_DOCS_TITLE },
    });
    expect(response.body.paths).toHaveProperty('/api/v1/tasks');
  });

  it('serves Swagger UI with a docs-scoped content security policy', async () => {
    const response = await request(createTestApp()).get(API_DOCS_PATH);

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/text\/html/);
    expect(response.text).toContain('<div id="swagger-ui"></div>');
    expect(response.text).toContain(`href="${API_DOCS_PATH}/swagger-ui.css"`);
    expect(response.text).toContain(`src="${API_DOCS_PATH}/swagger-ui-bundle.js"`);
    expect(response.text).not.toContain('"./swagger-ui');
    expect(response.headers['content-security-policy']).toContain(
      "style-src 'self' 'unsafe-inline'",
    );
  });

  it('serves Swagger UI assets under the docs path', async () => {
    const stylesheet = await request(createTestApp()).get(`${API_DOCS_PATH}/swagger-ui.css`);

    expect(stylesheet.status).toBe(200);
    expect(stylesheet.headers['content-type']).toMatch(/text\/css/);

    const initScript = await request(createTestApp()).get(`${API_DOCS_PATH}/swagger-ui-init.js`);

    expect(initScript.status).toBe(200);
    expect(initScript.headers['content-type']).toMatch(/javascript/);
    expect(initScript.text).toContain('SwaggerUIBundle');
  });

  it('can be disabled through application dependencies', async () => {
    const response = await request(createTestApp({ docsEnabled: false })).get(OPENAPI_JSON_PATH);

    expect(response.status).toBe(404);
  });
});
