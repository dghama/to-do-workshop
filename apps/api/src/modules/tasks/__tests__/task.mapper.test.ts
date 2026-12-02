import {
  toPrismaCreateData,
  toTaskEntity,
} from '@modules/tasks/infrastructure/persistence/task.mapper.js';
import { aTaskEntity } from '@test-utils/task.fixtures.js';

describe('task persistence mapper', () => {
  it('converts domain timestamps into Prisma date values', () => {
    const data = toPrismaCreateData(aTaskEntity());

    expect(data).toEqual({
      ...aTaskEntity().toSnapshot(),
      createdAt: new Date(aTaskEntity().toSnapshot().createdAt),
      updatedAt: new Date(aTaskEntity().toSnapshot().updatedAt),
    });
  });

  it('rehydrates a Prisma row into the domain entity', () => {
    const row = { ...aTaskEntity().toSnapshot(), createdAt: new Date(), updatedAt: new Date() };

    const task = toTaskEntity(row);

    expect(task.toSnapshot()).toEqual({
      ...row,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    });
  });
});
