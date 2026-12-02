import { CreateTaskResponseSchema, type CreateTaskResponse } from '@todo/shared';
import type { CreateTaskDto } from '@modules/tasks/application/dtos/create-task.dto.js';
import type { CreateTaskUseCase } from '@modules/tasks/application/use-cases/create-task.use-case.js';

export type TasksController = {
  createTask(input: CreateTaskDto): Promise<CreateTaskResponse>;
};

export function createTasksController({
  createTask,
}: {
  createTask: CreateTaskUseCase;
}): TasksController {
  return {
    async createTask(input) {
      const task = await createTask.execute(input);
      return CreateTaskResponseSchema.parse(task.toSnapshot());
    },
  };
}
