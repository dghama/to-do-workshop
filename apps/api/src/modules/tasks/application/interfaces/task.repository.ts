import type { TaskEntity } from '@modules/tasks/domain/entities/task.entity.js';

/** Output port. Infrastructure implements it; use cases depend only on this contract. */
export interface TaskRepository {
  create(task: TaskEntity): Promise<TaskEntity>;
  findByScheduledDate(scheduledDate: string): Promise<TaskEntity[]>;
}
