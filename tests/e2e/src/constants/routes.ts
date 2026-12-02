/** Browser routes under test, mirroring the web app's navigation constants. */
export const WEB_ROUTES = {
  home: '/',
  createTask: '/tasks/new',
  unknown: '/this-page-does-not-exist',
} as const;
