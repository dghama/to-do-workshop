import type { PrismaClient } from '@api/generated/prisma/client.js';
import type { TaskRepository } from '@modules/tasks/application/interfaces/task.repository.js';
import type { TaskEntity } from '@modules/tasks/domain/entities/task.entity.js';
import {
  toPrismaCreateData,
  toTaskEntity,
} from '@modules/tasks/infrastructure/persistence/task.mapper.js';

/** Lazily resolves Prisma so apps without a database can still boot. */
export function createPrismaTaskRepository(getClient: () => PrismaClient): TaskRepository {
  return {
    async create(task: TaskEntity) {
      const record = await getClient().task.create({ data: toPrismaCreateData(task) });
      return toTaskEntity(record);
    },
    async findByScheduledDate(scheduledDate: string) {
      const records = await getClient().task.findMany({ where: { scheduledDate } });
      return records.map(toTaskEntity);
    },
  };
}
