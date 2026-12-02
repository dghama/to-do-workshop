ALTER TABLE "tasks"
ADD COLUMN "description" TEXT,
ADD COLUMN "scheduled_date" VARCHAR(10),
ADD COLUMN "start_time" VARCHAR(5),
ADD COLUMN "end_time" VARCHAR(5);
