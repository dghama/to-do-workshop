import { API_DOCS_PATH, API_DOCS_TITLE, API_DOCS_VERSION, OPENAPI_JSON_PATH } from '@todo/shared';

export const API_DOCS_ROUTE = '/docs';
export const OPENAPI_JSON_ROUTE = '/openapi.json';

export { API_DOCS_PATH, API_DOCS_TITLE, API_DOCS_VERSION, OPENAPI_JSON_PATH };

export const API_DOCS_DESCRIPTION =
  'Versioned To-Do Workshop API. Successful responses use `{ "data": ... }`; errors use `{ "error": { "code", "message", "requestId", "details? } }`. The machine-readable document is available at `/api/v1/docs/openapi.json`.';
