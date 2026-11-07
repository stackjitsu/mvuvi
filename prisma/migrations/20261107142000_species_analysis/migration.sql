-- An optional, transient-image model suggestion and attributable selection.
-- This does not modify or verify the checked landing species or retain photos.
CREATE TABLE "species_analysis" (
  "id" TEXT NOT NULL,
  "batchId" TEXT NOT NULL,
  "requestedById" TEXT NOT NULL,
  "requestKey" TEXT NOT NULL,
  "imageSha256" TEXT NOT NULL,
  "result" JSONB NOT NULL,
  "selectedName" TEXT,
  "selectionMode" TEXT,
  "selectedById" TEXT,
  "selectedAt" TIMESTAMPTZ(3),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "species_analysis_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "species_analysis_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "landing_batch"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "species_analysis_requestedById_fkey" FOREIGN KEY ("requestedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "species_analysis_selectedById_fkey" FOREIGN KEY ("selectedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "species_analysis_batchId_requestKey_key" ON "species_analysis"("batchId", "requestKey");
CREATE INDEX "species_analysis_batchId_createdAt_idx" ON "species_analysis"("batchId", "createdAt" DESC);
