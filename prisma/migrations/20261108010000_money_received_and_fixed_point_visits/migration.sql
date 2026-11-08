-- AlterTable
ALTER TABLE "landing_batch" ADD COLUMN "saleReceivedAt" TIMESTAMPTZ(3);

-- CreateTable
CREATE TABLE "environmental_fixed_point" (
  "id" TEXT NOT NULL,
  "siteId" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "environmental_fixed_point_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "environmental_visit" (
  "id" TEXT NOT NULL,
  "pointId" TEXT NOT NULL,
  "recordedById" TEXT NOT NULL,
  "visitedAt" TIMESTAMPTZ(3) NOT NULL,
  "areaSqm" DECIMAL(10,2) NOT NULL,
  "itemCount" INTEGER NOT NULL,
  "method" TEXT NOT NULL,
  "note" TEXT,
  "recordedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "environmental_visit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "environmental_fixed_point_siteId_label_key" ON "environmental_fixed_point"("siteId", "label");

-- CreateIndex
CREATE INDEX "environmental_visit_pointId_visitedAt_idx" ON "environmental_visit"("pointId", "visitedAt");

-- AddForeignKey
ALTER TABLE "environmental_fixed_point" ADD CONSTRAINT "environmental_fixed_point_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "landing_site"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "environmental_visit" ADD CONSTRAINT "environmental_visit_pointId_fkey" FOREIGN KEY ("pointId") REFERENCES "environmental_fixed_point"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "environmental_visit" ADD CONSTRAINT "environmental_visit_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
