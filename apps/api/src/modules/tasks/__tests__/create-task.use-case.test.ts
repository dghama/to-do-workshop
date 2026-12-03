import {
  createTaskUseCase,
  type CreateTaskUseCase,
} from '@modules/tasks/application/use-cases/create-task.use-case.js';
import type { TaskRepository } from '@modules/tasks/application/interfaces/task.repository.js';
import type { TaskEntity } from '@modules/tasks/domain/entities/task.entity.js';
import { aTaskEntity } from '@test-utils/task.fixtures.js';

const NOW = new Date('2026-11-27T12:00:00.000Z');
const NEW_TASK_ID = '22222222-2222-4222-8222-222222222222';

function recordingRepository() {
  const saved: TaskEntity[] = [];
  const repository: TaskRepository = {
    async create(task) {
      saved.push(task);
      return task;
    },
    async findByScheduledDate() {
      return [];
    },
  };
  return { saved, repository };
}

function useCase(repository: TaskRepository): CreateTaskUseCase {
  return createTaskUseCase({ repository, now: () => NOW, generateId: () => NEW_TASK_ID });
}

describe('create task use case', () => {
  it.each([
    [{ title: '   ' }],
    [{ title: 'Task', startTime: '09:00', endTime: '09:00' }],
    [{ title: 'Task', startTime: '10:00', endTime: '09:00' }],
  ])('does not persist invalid task data %#', async (input) => {
    const { saved, repository } = recordingRepository();

    await expect(useCase(repository).execute(input)).rejects.toThrow();
    expect(saved).toHaveLength(0);
  });

  it.each([
    [{ title: 'Start only', startTime: '09:00' }, { startTime: '09:00' }],
    [{ title: 'End only', endTime: '17:00' }, { endTime: '17:00' }],
    [{ title: 'Dated', scheduledDate: '2026-11-27' }, { scheduledDate: '2026-11-27' }],
    [{ title: 'Unscheduled' }, {}],
  ])(
    'preserves independent optional values and always creates an incomplete task',
    async (input, expected) => {
      const { saved, repository } = recordingRepository();

      await useCase(repository).execute(input);

      expect(saved).toHaveLength(1);
      expect(saved[0]!.toSnapshot()).toEqual({
        id: NEW_TASK_ID,
        title: input.title,
        description: null,
        scheduledDate: null,
        startTime: null,
        endTime: null,
        ...expected,
        completed: false,
        createdAt: NOW.toISOString(),
        updatedAt: NOW.toISOString(),
      });
    },
  );

  it('trims titles before persisting', async () => {
    const { saved, repository } = recordingRepository();

    await useCase(repository).execute({ title: '  Plan release  ' });

    expect(saved[0]!.title).toBe('Plan release');
  });

  it('returns the entity produced by the repository', async () => {
    const persisted = aTaskEntity();
    const repository: TaskRepository = {
      async create() {
        return persisted;
      },
      async findByScheduledDate() {
        return [];
      },
    };

    const result = await useCase(repository).execute({ title: 'Plan release' });

    expect(result).toBe(persisted);
  });
});
