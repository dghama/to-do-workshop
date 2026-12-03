import type { Router } from 'express';
import type { PrismaClient } from '@api/generated/prisma/client.js';
import { getPrismaClient } from '@db/client.js';
import {
  createTaskUseCase,
  type CreateTaskUseCase,
} from '@modules/tasks/application/use-cases/create-task.use-case.js';
import {
  listTasksByDateUseCase,
  type ListTasksByDateUseCase,
} from '@modules/tasks/application/use-cases/list-tasks-by-date.use-case.js';
import type { TaskRepository } from '@modules/tasks/application/interfaces/task.repository.js';
import { createPrismaTaskRepository } from '@modules/tasks/infrastructure/persistence/prisma-task.repository.js';
import {
  createTasksController,
  type TasksController,
} from '@modules/tasks/presentation/controllers/tasks.controller.js';
import { createTasksRouter } from '@modules/tasks/presentation/routes/task.routes.js';

export type TasksModuleDependencies = {
  getClient?: () => PrismaClient;
  repository?: TaskRepository;
  createTaskUseCase?: CreateTaskUseCase;
  listTasksByDateUseCase?: ListTasksByDateUseCase;
  now?: () => Date;
  generateId?: () => string;
};

export type TasksModule = {
  repository: TaskRepository;
  createTask: CreateTaskUseCase;
  listTasksByDate: ListTasksByDateUseCase;
  controller: TasksController;
  router: Router;
};

/** Feature composition root: wires the task layers without owning business logic. */
export function createTasksModule(dependencies: TasksModuleDependencies = {}): TasksModule {
  const repository =
    dependencies.repository ??
    createPrismaTaskRepository(dependencies.getClient ?? (() => getPrismaClient()));
  const createTask =
    dependencies.createTaskUseCase ??
    createTaskUseCase({
      repository,
      ...(dependencies.now ? { now: dependencies.now } : {}),
      ...(dependencies.generateId ? { generateId: dependencies.generateId } : {}),
    });
  const listTasksByDate =
    dependencies.listTasksByDateUseCase ?? listTasksByDateUseCase({ repository });
  const controller = createTasksController({
    createTask,
    listTasksByScheduledDate: listTasksByDate,
  });
  const router = createTasksRouter({ controller });

  return { repository, createTask, listTasksByDate, controller, router };
}
