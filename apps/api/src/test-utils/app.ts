import { createApp, type AppDependencies } from '@api/app.js';
import { silentLogger } from '@test-utils/logger.js';

/** Builds the real Express app with a silent logger for HTTP-level tests. */
export function createTestApp(dependencies: Omit<AppDependencies, 'logger'> = {}) {
  return createApp({ ...dependencies, logger: silentLogger });
}
