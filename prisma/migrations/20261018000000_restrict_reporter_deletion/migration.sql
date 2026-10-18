ALTER TABLE "report"
DROP CONSTRAINT "report_reporterId_fkey";

ALTER TABLE "report"
ADD CONSTRAINT "report_reporterId_fkey"
FOREIGN KEY ("reporterId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
