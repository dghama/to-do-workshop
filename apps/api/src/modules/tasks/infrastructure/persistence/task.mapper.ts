import type { Task as PrismaTask } from '@api/generated/prisma/client.js';
import { TaskEntity } from '@modules/tasks/domain/entities/task.entity.js';

export type PrismaTaskRecord = Pick<
  PrismaTask,
  | 'id'
  | 'title'
  | 'description'
  | 'scheduledDate'
  | 'startTime'
  | 'endTime'
  | 'completed'
  | 'createdAt'
  | 'updatedAt'
>;

/** Translates the domain model into the Prisma persistence shape. */
export function toPrismaCreateData(task: TaskEntity) {
  const snapshot = task.toSnapshot();

  return {
    ...snapshot,
    createdAt: new Date(snapshot.createdAt),
    updatedAt: new Date(snapshot.updatedAt),
  };
}

/** Rebuilds the domain model from a Prisma row. */
export function toTaskEntity(record: PrismaTaskRecord): TaskEntity {
  return TaskEntity.rehydrate({
    ...record,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  });
}
