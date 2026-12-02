import { z } from 'zod';

const booleanFromString = z
  .enum(['true', 'false', '1', '0'])
  .transform((value) => value === 'true' || value === '1');

const apiEnvironmentSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'staging', 'production']).default('development'),
    API_PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
    API_DOCS_ENABLED: booleanFromString.optional(),
    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),
    WEB_ORIGIN: z.string().url().default('http://localhost:5173'),
    DATABASE_URL: z.string().url().optional(),
  })
  .transform((environment) => ({
    ...environment,
    API_DOCS_ENABLED: environment.API_DOCS_ENABLED ?? environment.NODE_ENV !== 'production',
  }));

export type ApiEnvironment = z.output<typeof apiEnvironmentSchema>;

export function getApiEnvironment(): ApiEnvironment {
  return apiEnvironmentSchema.parse(process.env);
}
