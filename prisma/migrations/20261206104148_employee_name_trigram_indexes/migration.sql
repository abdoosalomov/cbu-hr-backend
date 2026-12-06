-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- CreateIndex
CREATE INDEX "employee_last_name_idx" ON "employee" USING GIN ("last_name" gin_trgm_ops);

-- CreateIndex
CREATE INDEX "employee_first_name_idx" ON "employee" USING GIN ("first_name" gin_trgm_ops);

-- CreateIndex
CREATE INDEX "employee_middle_name_idx" ON "employee" USING GIN ("middle_name" gin_trgm_ops);
