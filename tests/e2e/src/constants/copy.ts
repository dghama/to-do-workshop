/** User-visible strings asserted by browser scenarios. */
export const UI_COPY = {
  brand: 'To-Do Workshop home',
  homeHeading: "Today's tasks",
  homeDescription: 'Review your scheduled tasks and today’s progress.',
  homeLoading: "Loading today's tasks…",
  homeEmpty: 'No tasks scheduled for today.',
  homeError: "Today's tasks could not be loaded.",
  todayProgress: 'Progress',
  todayTaskList: "Today's tasks",
  createTaskLink: 'Create a task',
  createTaskHeading: 'Create a task',
  save: 'Save task',
  saving: 'Saving task…',
  saveError: 'Unable to save the task. Please try again.',
  titleError: 'Enter a task title.',
  endTimeError: 'End time must be later than start time.',
  scheduled: 'Scheduled for 2026-11-27.',
  unscheduled: 'This task is unscheduled.',
  notFoundHeading: 'This page does not exist',
  returnLink: 'Return to the application',
  retry: 'Try again',
} as const;

export const FIELD_LABELS = {
  title: 'Title',
  description: 'Description',
  scheduledDate: 'Scheduled date',
  startTime: 'Start time',
  endTime: 'End time',
} as const;
