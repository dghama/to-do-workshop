/** Runtime configuration for the E2E suite. Environment variables are the
 * only way to point the suite at a different stack (local, CI, containers). */

function readUrl(name: string, fallback: string): string {
  const value = process.env[name] ?? fallback;
  return value.replace(/\/+$/, '');
}

function readPort(url: string, fallback: string): string {
  return new URL(url).port || fallback;
}

export const E2E_ENVIRONMENT = {
  apiBaseUrl: readUrl('TODO_E2E_API_BASE_URL', 'http://127.0.0.1:3000'),
  webBaseUrl: readUrl('TODO_E2E_WEB_BASE_URL', 'http://127.0.0.1:5173'),
  databaseUrl:
    process.env.TODO_E2E_DATABASE_URL ??
    'postgresql://todo:todo@127.0.0.1:5432/todo_dev?schema=public',
  isCI: Boolean(process.env.CI),
  /** Off by default: a server already on the E2E port may be a stale build from
   * another worktree or terminal. Opt in explicitly with TODO_E2E_REUSE_SERVERS=1. */
  reuseExistingServers: !process.env.CI && process.env.TODO_E2E_REUSE_SERVERS === '1',
} as const;

export const E2E_PORTS = {
  api: readPort(E2E_ENVIRONMENT.apiBaseUrl, '3000'),
  web: readPort(E2E_ENVIRONMENT.webBaseUrl, '5173'),
} as const;
