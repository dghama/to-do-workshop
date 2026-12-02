import type { CreateTaskRequest } from '@test-types/api';

/** Named scenario tables keep specs declarative and make gaps obvious. */
export const DATE_SCENARIOS = [
  { name: 'February 29 outside a leap year', value: '2026-02-29' },
  { name: 'thirteenth month', value: '2026-13-01' },
  { name: 'day/month/year format', value: '27-11-2026' },
] as const;

export const TIME_SCENARIOS = [
  { name: 'hour 24', value: '24:00' },
  { name: 'minute 60', value: '09:60' },
  { name: 'single-digit hour', value: '9:30' },
] as const;

export const INVALID_RANGE_SCENARIOS = [
  { name: 'identical times', startTime: '10:00', endTime: '10:00' },
  { name: 'reversed times', startTime: '10:00', endTime: '09:59' },
] as const;

export const INCOMPLETE_SCHEDULE_SCENARIOS: ReadonlyArray<{
  name: string;
  input: Partial<CreateTaskRequest>;
}> = [
  { name: 'start time only', input: { startTime: '09:00' } },
  { name: 'end time only', input: { endTime: '17:00' } },
  { name: 'date only', input: { scheduledDate: '2026-11-27' } },
  { name: 'no scheduling fields', input: {} },
];

export const EXPLICIT_NULL_SCENARIO: CreateTaskRequest = {
  title: 'Explicit nulls',
  description: null,
  scheduledDate: null,
  startTime: null,
  endTime: null,
};
