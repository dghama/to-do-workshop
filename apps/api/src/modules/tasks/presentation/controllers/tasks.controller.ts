import {
  CreateTaskResponseSchema,
  TaskListResponseSchema,
  type CreateTaskResponse,
  type GetTasksByScheduledDateQuery,
  type TaskListResponse,
} from '@todo/shared';
import type { CreateTaskDto } from '@modules/tasks/application/dtos/create-task.dto.js';
import type { CreateTaskUseCase } from '@modules/tasks/application/use-cases/create-task.use-case.js';
import type { ListTasksByDateUseCase } from '@modules/tasks/application/use-cases/list-tasks-by-date.use-case.js';

export type TasksController = {
  createTask(input: CreateTaskDto): Promise<CreateTaskResponse>;
  listTasksByScheduledDate(query: GetTasksByScheduledDateQuery): Promise<TaskListResponse>;
};

export function createTasksController({
  createTask,
  listTasksByScheduledDate,
}: {
  createTask: CreateTaskUseCase;
  listTasksByScheduledDate: ListTasksByDateUseCase;
}): TasksController {
  return {
    async createTask(input) {
      const task = await createTask.execute(input);
      return CreateTaskResponseSchema.parse(task.toSnapshot());
    },
    async listTasksByScheduledDate(query) {
      const tasks = await listTasksByScheduledDate.execute(query);
      return TaskListResponseSchema.parse(tasks.map((task) => task.toSnapshot()));
    },
  };
}
