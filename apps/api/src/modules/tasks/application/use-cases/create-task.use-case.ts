import { randomUUID } from 'node:crypto';
import {
  CreateTaskDtoSchema,
  type CreateTaskDto,
} from '@modules/tasks/application/dtos/create-task.dto.js';
import type { TaskRepository } from '@modules/tasks/application/interfaces/task.repository.js';
import { TaskEntity } from '@modules/tasks/domain/entities/task.entity.js';

export type CreateTaskUseCase = {
  execute(input: CreateTaskDto): Promise<TaskEntity>;
};

export type CreateTaskUseCaseDependencies = {
  repository: TaskRepository;
  now?: () => Date;
  generateId?: () => string;
};

export function createTaskUseCase({
  repository,
  now = () => new Date(),
  generateId = randomUUID,
}: CreateTaskUseCaseDependencies): CreateTaskUseCase {
  return {
    async execute(input) {
      const dto = CreateTaskDtoSchema.parse(input);
      const task = TaskEntity.create(
        {
          title: dto.title,
          description: dto.description ?? null,
          scheduledDate: dto.scheduledDate ?? null,
          startTime: dto.startTime ?? null,
          endTime: dto.endTime ?? null,
        },
        { id: generateId(), createdAt: now().toISOString() },
      );

      return repository.create(task);
    },
  };
}
