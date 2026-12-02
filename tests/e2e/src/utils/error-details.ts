import type { ApiErrorResponse } from '@test-types/api';

/** Returns the first reported issue for a field, if the API supplied one. */
export function errorForField(error: ApiErrorResponse, field: string): string | undefined {
  return error.error.details?.find((detail) => detail.path.includes(field))?.message;
}
