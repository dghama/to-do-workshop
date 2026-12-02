export const API_PREFIX = '/api/v1';
export const API_HEALTH_RESOURCE = 'health';
export const TASKS_RESOURCE = 'tasks';
export const API_DOCS_RESOURCE = 'docs';

export const API_HEALTH_PATH = `${API_PREFIX}/${API_HEALTH_RESOURCE}`;
export const API_READINESS_PATH = `${API_HEALTH_PATH}/ready`;
export const API_TASKS_PATH = `${API_PREFIX}/${TASKS_RESOURCE}`;
export const API_DOCS_PATH = `${API_PREFIX}/${API_DOCS_RESOURCE}`;
export const OPENAPI_JSON_PATH = `${API_DOCS_PATH}/openapi.json`;

export const API_DOCS_TITLE = 'To-Do Workshop API documentation';
export const API_DOCS_VERSION = '1.0.0';
export const TASK_TITLE_MAX_LENGTH = 240;
