import { createBrowserRouter, type RouteObject } from 'react-router';
import { AppLayout } from '@components/layout/AppLayout';
import { APP_CHILD_ROUTES, APP_ROUTES } from '@constants/navigation';
import { HomePage } from '@modules/home';
import { CreateTaskPage } from '@modules/tasks';
import { NotFoundPage } from '@pages/NotFoundPage';

export const routeDefinitions: RouteObject[] = [
  {
    path: APP_ROUTES.home,
    element: <AppLayout />,
    children: [
      {
        index: true,
        element: <HomePage />,
      },
      {
        path: APP_CHILD_ROUTES.createTask,
        element: <CreateTaskPage />,
      },
      {
        path: APP_ROUTES.notFound,
        element: <NotFoundPage />,
      },
    ],
  },
];

export function createAppRouter() {
  return createBrowserRouter(routeDefinitions);
}
