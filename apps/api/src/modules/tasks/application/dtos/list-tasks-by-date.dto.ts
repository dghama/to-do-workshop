import {
  GetTasksByScheduledDateQuerySchema,
  type GetTasksByScheduledDateQuery,
} from '@todo/shared';

/** Application boundary for the shared scheduled-date query contract. */
export const ListTasksByDateDtoSchema = GetTasksByScheduledDateQuerySchema;
export type ListTasksByDateDto = GetTasksByScheduledDateQuery;
