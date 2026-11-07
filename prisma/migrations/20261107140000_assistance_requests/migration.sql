-- Generic internal assistance requests; no finance values or proposed changes.
CREATE TABLE "assistance_request" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "landingId" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'requested',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "assistance_request_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "assistance_request_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "assistance_request_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "landing_site"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "assistance_request_landingId_fkey" FOREIGN KEY ("landingId") REFERENCES "landing"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "assistance_request_ownerId_idempotencyKey_key" ON "assistance_request"("ownerId", "idempotencyKey");
CREATE INDEX "assistance_request_siteId_createdAt_idx" ON "assistance_request"("siteId", "createdAt" DESC);
