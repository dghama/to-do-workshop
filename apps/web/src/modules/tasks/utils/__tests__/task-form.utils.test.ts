import { CreateTaskRequestSchema } from '@todo/shared';
import { aTaskFormValues } from '@test-utils/task.fixtures';
import { toTaskFormErrors, toTaskRequestPayload } from '../task-form.utils';

describe('task form utilities', () => {
  it('omits empty optional values from the request payload', () => {
    expect(
      toTaskRequestPayload(aTaskFormValues({ title: 'Plan release', startTime: '09:30' })),
    ).toEqual({ title: 'Plan release', startTime: '09:30' });
  });

  it('keeps explicit values for every filled field', () => {
    const payload = toTaskRequestPayload(
      aTaskFormValues({
        title: 'Plan release',
        description: 'Prepare agenda',
        scheduledDate: '2026-11-27',
        startTime: '09:30',
        endTime: '10:30',
      }),
    );

    expect(CreateTaskRequestSchema.safeParse(payload).success).toBe(true);
  });

  it('maps issues to their associated form fields', () => {
    const result = CreateTaskRequestSchema.safeParse({ title: ' ', endTime: '24:00' });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(toTaskFormErrors(result.error)).toEqual({
        title: 'Enter a task title.',
        endTime: 'Use a valid time in HH:mm format.',
      });
    }
  });
});
