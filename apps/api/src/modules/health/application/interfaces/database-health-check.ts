/** Output port for infrastructure that can verify database connectivity. */
export type DatabaseHealthCheck = () => Promise<void>;
