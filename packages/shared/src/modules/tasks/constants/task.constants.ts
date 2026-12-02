import { TASK_TITLE_MAX_LENGTH } from '@constants/api.constants.js';

export { TASK_TITLE_MAX_LENGTH };

export const TASK_FORM_FIELDS = [
  'title',
  'description',
  'scheduledDate',
  'startTime',
  'endTime',
] as const;
