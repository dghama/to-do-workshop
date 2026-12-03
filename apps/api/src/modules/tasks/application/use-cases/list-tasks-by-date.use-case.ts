import {
  ListTasksByDateDtoSchema,
  type ListTasksByDateDto,
} from '@modules/tasks/application/dtos/list-tasks-by-date.dto.js';
import type { TaskRepository } from '@modules/tasks/application/interfaces/task.repository.js';
import type { TaskEntity } from '@modules/tasks/domain/entities/task.entity.js';

export type ListTasksByDateUseCase = {
  execute(input: ListTasksByDateDto): Promise<TaskEntity[]>;
};

export type ListTasksByDateUseCaseDependencies = {
  repository: TaskRepository;
};

export function listTasksByDateUseCase({
  repository,
}: ListTasksByDateUseCaseDependencies): ListTasksByDateUseCase {
  return {
    async execute(input) {
      const dto = ListTasksByDateDtoSchema.parse(input);
      return repository.findByScheduledDate(dto.scheduledDate);
    },
  };
}
