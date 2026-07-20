
-- CreateEnum
CREATE TYPE "MarketingKind" AS ENUM ('influencer', 'organization', 'content', 'ads', 'event', 'referral', 'early_bird', 'other');

-- CreateEnum
CREATE TYPE "MarketingStatus" AS ENUM ('idea', 'contacted', 'agreed', 'live', 'done');

-- CreateEnum
CREATE TYPE "MeetingAudience" AS ENUM ('cofounders', 'marketing', 'dev_team', 'investors', 'customers', 'other');

-- AlterEnum
ALTER TYPE "DeploymentPhase" ADD VALUE 'alpha';

-- AlterEnum
BEGIN;
CREATE TYPE "ProjectStage_new" AS ENUM ('concept', 'alpha_testing', 'beta_testing', 'gtm', 'released');
ALTER TABLE "public"."Project" ALTER COLUMN "stage" DROP DEFAULT;
-- Remap the retired 'beta_validation' stage to its successor 'beta_testing'.
ALTER TABLE "Project" ALTER COLUMN "stage" TYPE "ProjectStage_new" USING (
  CASE WHEN "stage"::text = 'beta_validation' THEN 'beta_testing' ELSE "stage"::text END::"ProjectStage_new"
);
ALTER TYPE "ProjectStage" RENAME TO "ProjectStage_old";
ALTER TYPE "ProjectStage_new" RENAME TO "ProjectStage";
DROP TYPE "public"."ProjectStage_old";
ALTER TABLE "Project" ALTER COLUMN "stage" SET DEFAULT 'concept';
COMMIT;

-- AlterTable
ALTER TABLE "Feature" ADD COLUMN     "targetVersion" TEXT;

-- CreateTable
CREATE TABLE "Competitor" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "website" TEXT,
    "pricing" TEXT,
    "features" TEXT[],
    "strengths" TEXT,
    "weaknesses" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Competitor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MarketingItem" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "kind" "MarketingKind" NOT NULL,
    "partner" TEXT,
    "status" "MarketingStatus" NOT NULL DEFAULT 'idea',
    "budget" INTEGER,
    "link" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MarketingItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MeetingNote" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "audience" "MeetingAudience" NOT NULL DEFAULT 'other',
    "attendees" TEXT[],
    "date" TIMESTAMP(3) NOT NULL,
    "content" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MeetingNote_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Competitor_workspaceId_idx" ON "Competitor"("workspaceId");

-- CreateIndex
CREATE INDEX "Competitor_projectId_idx" ON "Competitor"("projectId");

-- CreateIndex
CREATE INDEX "MarketingItem_workspaceId_idx" ON "MarketingItem"("workspaceId");

-- CreateIndex
CREATE INDEX "MarketingItem_projectId_idx" ON "MarketingItem"("projectId");

-- CreateIndex
CREATE INDEX "MeetingNote_workspaceId_idx" ON "MeetingNote"("workspaceId");

-- CreateIndex
CREATE INDEX "MeetingNote_projectId_idx" ON "MeetingNote"("projectId");

-- AddForeignKey
ALTER TABLE "Competitor" ADD CONSTRAINT "Competitor_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Competitor" ADD CONSTRAINT "Competitor_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MarketingItem" ADD CONSTRAINT "MarketingItem_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MarketingItem" ADD CONSTRAINT "MarketingItem_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MeetingNote" ADD CONSTRAINT "MeetingNote_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MeetingNote" ADD CONSTRAINT "MeetingNote_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

