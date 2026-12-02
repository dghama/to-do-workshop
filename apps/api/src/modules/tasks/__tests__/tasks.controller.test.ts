import { createTasksController } from '@modules/tasks/presentation/controllers/tasks.controller.js';
import type { CreateTaskUseCase } from '@modules/tasks/application/use-cases/create-task.use-case.js';
import { aCreateTaskRequest, aTaskEntity } from '@test-utils/task.fixtures.js';

describe('tasks controller', () => {
  it('maps the domain entity to the shared response contract', async () => {
    const task = aTaskEntity({ title: 'Controller task' });
    let callCount = 0;
    const createTask: CreateTaskUseCase = {
      async execute() {
        callCount += 1;
        return task;
      },
    };
    const controller = createTasksController({ createTask });

    const result = await controller.createTask(aCreateTaskRequest());

    expect(result).toEqual(task.toSnapshot());
    expect(callCount).toBe(1);
  });
});
