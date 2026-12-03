import { listTasksByDateUseCase } from '@modules/tasks/application/use-cases/list-tasks-by-date.use-case.js';
import type { TaskRepository } from '@modules/tasks/application/interfaces/task.repository.js';
import { aTaskEntity } from '@test-utils/task.fixtures.js';

describe('list tasks by date use case', () => {
  it('returns matching tasks for the requested scheduled date', async () => {
    const tasks = [aTaskEntity({ scheduledDate: '2026-11-27' })];
    const requestedDates: string[] = [];
    const repository: TaskRepository = {
      async create(task) {
        return task;
      },
      async findByScheduledDate(scheduledDate) {
        requestedDates.push(scheduledDate);
        return tasks;
      },
    };

    const result = await listTasksByDateUseCase({ repository }).execute({
      scheduledDate: '2026-11-27',
    });

    expect(requestedDates).toEqual(['2026-11-27']);
    expect(result).toEqual(tasks);
  });

  it('returns an empty result when the date has no tasks', async () => {
    const repository: TaskRepository = {
      async create(task) {
        return task;
      },
      async findByScheduledDate() {
        return [];
      },
    };

    await expect(
      listTasksByDateUseCase({ repository }).execute({ scheduledDate: '2026-11-28' }),
    ).resolves.toEqual([]);
  });

  it('rejects invalid dates before querying the repository', async () => {
    let queryCount = 0;
    const repository: TaskRepository = {
      async create(task) {
        return task;
      },
      async findByScheduledDate() {
        queryCount += 1;
        return [];
      },
    };

    await expect(
      listTasksByDateUseCase({ repository }).execute({ scheduledDate: '2026-02-29' }),
    ).rejects.toThrow();
    expect(queryCount).toBe(0);
  });
});
