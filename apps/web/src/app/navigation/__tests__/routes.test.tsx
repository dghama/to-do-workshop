import { APP_CHILD_ROUTES, APP_ROUTES } from '@constants/navigation';
import { routeDefinitions } from '@app/navigation/routes';

describe('route definitions', () => {
  it('wires the home, create-task and fallback routes under the app layout', () => {
    const children = routeDefinitions[0]?.children ?? [];
    const paths = children.map((route) => route.path);

    expect(routeDefinitions[0]?.path).toBe(APP_ROUTES.home);
    expect(paths).toContain(APP_CHILD_ROUTES.createTask);
    expect(paths).toContain(APP_CHILD_ROUTES.notFound);
    expect(children.some((route) => route.index)).toBe(true);
  });
});
