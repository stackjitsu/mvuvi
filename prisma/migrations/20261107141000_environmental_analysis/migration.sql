-- Versioned live model results are evidence context, not human decisions.
CREATE TABLE "environmental_analysis" (
    "id" TEXT NOT NULL,
    "surveyId" TEXT NOT NULL,
    "requestedById" TEXT NOT NULL,
    "imageSha256" TEXT NOT NULL,
    "requestKey" TEXT NOT NULL,
    "result" JSONB NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "environmental_analysis_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "environmental_analysis_surveyId_fkey" FOREIGN KEY ("surveyId") REFERENCES "environmental_survey"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "environmental_analysis_requestedById_fkey" FOREIGN KEY ("requestedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "environmental_analysis_surveyId_requestKey_key" ON "environmental_analysis"("surveyId", "requestKey");
CREATE INDEX "environmental_analysis_surveyId_createdAt_idx" ON "environmental_analysis"("surveyId", "createdAt" DESC);
