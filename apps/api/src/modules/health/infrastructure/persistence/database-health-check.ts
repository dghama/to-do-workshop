import { checkDatabaseConnection } from '@db/health-check.js';
import type { DatabaseHealthCheck } from '@modules/health/application/interfaces/database-health-check.js';

export const databaseHealthCheck: DatabaseHealthCheck = checkDatabaseConnection;
