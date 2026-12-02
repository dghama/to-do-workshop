import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Client } from 'pg';

const migrationPath = fileURLToPath(
  new URL(
    '../../../../prisma/migrations/20261126160000_create_task_fields/migration.sql',
    import.meta.url,
  ),
);

function migrationDatabaseUrl(): string {
  const connectionString = process.env.TODO_MIGRATION_TEST_DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      'TODO_MIGRATION_TEST_DATABASE_URL must point to a disposable PostgreSQL database.',
    );
  }
  return connectionString;
}

async function withMigratedSchema(run: (client: Client) => Promise<void>): Promise<void> {
  const schema = `scrum16_${randomUUID().replace(/-/g, '')}`;
  const client = new Client({ connectionString: migrationDatabaseUrl() });
  await client.connect();

  try {
    await client.query(`CREATE SCHEMA "${schema}"`);
    await client.query(`SET search_path TO "${schema}"`);
    await client.query(`
      CREATE TABLE "tasks" (
        "id" UUID NOT NULL PRIMARY KEY,
        "title" VARCHAR(240) NOT NULL,
        "completed" BOOLEAN NOT NULL DEFAULT false,
        "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at" TIMESTAMP(3) NOT NULL
      )
    `);
    await client.query(
      `INSERT INTO "tasks" ("id", "title", "completed", "updated_at")
       VALUES ($1, $2, $3, CURRENT_TIMESTAMP)`,
      ['36a5d752-d4f9-4c8d-8632-88d875abce50', 'Existing task', true],
    );
    await client.query(await readFile(migrationPath, 'utf8'));
    await run(client);
  } finally {
    await client.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    await client.end();
  }
}

describe('task-field migration', () => {
  it('preserves existing title and completion data while adding nullable fields', async () => {
    await withMigratedSchema(async (client) => {
      const result = await client.query(
        `SELECT "title", "completed", "description", "scheduled_date", "start_time", "end_time"
         FROM "tasks" WHERE "id" = $1`,
        ['36a5d752-d4f9-4c8d-8632-88d875abce50'],
      );

      expect(result.rows).toEqual([
        {
          title: 'Existing task',
          completed: true,
          description: null,
          scheduled_date: null,
          start_time: null,
          end_time: null,
        },
      ]);
    });
  });

  it('allows new rows to populate the added optional columns', async () => {
    await withMigratedSchema(async (client) => {
      await client.query(
        `INSERT INTO "tasks"
           ("id", "title", "description", "scheduled_date", "start_time", "end_time", "updated_at")
         VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP)`,
        [
          '11111111-1111-4111-8111-111111111111',
          'Scheduled task',
          'Prepare agenda',
          '2026-11-27',
          '09:30',
          '10:30',
        ],
      );

      const result = await client.query(
        `SELECT "description", "scheduled_date", "start_time", "end_time", "completed"
         FROM "tasks" WHERE "id" = $1`,
        ['11111111-1111-4111-8111-111111111111'],
      );

      expect(result.rows).toEqual([
        {
          description: 'Prepare agenda',
          scheduled_date: '2026-11-27',
          start_time: '09:30',
          end_time: '10:30',
          completed: false,
        },
      ]);
    });
  });
});
