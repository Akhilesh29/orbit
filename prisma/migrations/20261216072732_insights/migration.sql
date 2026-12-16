-- CreateTable
CREATE TABLE "InsightReport" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "items" JSONB NOT NULL,
    "dataHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InsightReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "InsightReport_workspaceId_key" ON "InsightReport"("workspaceId");

-- AddForeignKey
ALTER TABLE "InsightReport" ADD CONSTRAINT "InsightReport_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;
