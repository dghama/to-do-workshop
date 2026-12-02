import type { z } from 'zod';
import type { HealthResponseSchema, ReadinessResponseSchema } from '../schemas/health.schemas.js';

export type HealthResponse = z.infer<typeof HealthResponseSchema>;
export type ReadinessResponse = z.infer<typeof ReadinessResponseSchema>;
