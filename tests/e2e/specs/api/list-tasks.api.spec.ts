import { expect, test } from '@fixtures/api-test';
import { aTaskRequest, uniqueTitle } from '@factories/index';
import { readTaskListResponse, readTaskResponse } from '@utils/index';
import { HTTP_STATUS } from '@constants/api';
import type { CreateTaskResponse } from '@test-types/api';

function uniqueScheduledDate(): { scheduledDate: string; otherDate: string } {
  const offsetDays = (Date.now() + Math.floor(Math.random() * 20_000)) % 20_000;
  const date = new Date(Date.UTC(2026, 0, 1 + offsetDays));
  const otherDate = new Date(date.getTime() + 24 * 60 * 60 * 1000);

  return {
    scheduledDate: date.toISOString().slice(0, 10),
    otherDate: otherDate.toISOString().slice(0, 10),
  };
}

test('lists only tasks persisted for the requested scheduled date', async ({ tasksApi }) => {
  const { scheduledDate, otherDate } = uniqueScheduledDate();
  const firstTitle = uniqueTitle('Today');
  const secondTitle = uniqueTitle('Today');
  const requestedTitles = [firstTitle, secondTitle];
  const taskInputs = [
    aTaskRequest({ title: firstTitle, scheduledDate }),
    aTaskRequest({ title: secondTitle, scheduledDate }),
    aTaskRequest({ title: uniqueTitle('Other-date'), scheduledDate: otherDate }),
    aTaskRequest({ title: uniqueTitle('Unscheduled'), scheduledDate: null }),
  ];

  const createdTasks: CreateTaskResponse[] = [];
  for (const input of taskInputs) {
    const response = await tasksApi.create(input);
    expect(response.status()).toBe(HTTP_STATUS.created);
    createdTasks.push(await readTaskResponse(response));
  }

  const response = await tasksApi.listByScheduledDate(scheduledDate);

  expect(response.status()).toBe(HTTP_STATUS.ok);
  const tasks = await readTaskListResponse(response);
  expect(tasks.map((task) => task.id).sort()).toEqual(
    createdTasks
      .slice(0, 2)
      .map((task) => task.id)
      .sort(),
  );
  expect(tasks.map((task) => task.title).sort()).toEqual([...requestedTitles].sort());
});
