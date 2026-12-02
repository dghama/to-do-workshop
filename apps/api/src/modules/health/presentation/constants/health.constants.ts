import { ERROR_CODES } from '@constants/api.constants.js';

export const HEALTH_ROUTE = '/health';
export const READINESS_ROUTE = `${HEALTH_ROUTE}/ready`;

export const DATABASE_UNAVAILABLE_CODE = ERROR_CODES.DATABASE_UNAVAILABLE;
export const DATABASE_UNAVAILABLE_MESSAGE = 'The database is unavailable.';
