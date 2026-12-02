/** Absolute browser paths, shared by navigation, tests and documentation. */
export const APP_ROUTES = {
  home: '/',
  createTask: '/tasks/new',
  notFound: '*',
} as const;

/** Paths relative to the app layout, used by the nested route configuration. */
export const APP_CHILD_ROUTES = {
  createTask: 'tasks/new',
  notFound: '*',
} as const;
