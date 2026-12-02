import { Router } from 'express';
import type { TasksController } from '@modules/tasks/presentation/controllers/tasks.controller.js';
import {
  getCreateTaskBody,
  validateCreateTaskBody,
} from '@modules/tasks/presentation/validators/create-task.validator.js';
import { sendSuccess } from '@utils/api-response.js';

export const TASKS_ROUTE = '/tasks';

export type TasksRouterDependencies = {
  controller: TasksController;
};

export function createTasksRouter({ controller }: TasksRouterDependencies): Router {
  const router = Router();

  router.post(TASKS_ROUTE, validateCreateTaskBody, async (_request, response, next) => {
    try {
      const task = await controller.createTask(getCreateTaskBody(response));
      sendSuccess(response, 201, task);
    } catch (error) {
      next(error);
    }
  });

  return router;
}
