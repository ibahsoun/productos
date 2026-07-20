-- CreateEnum
CREATE TYPE "ProjectStage" AS ENUM ('concept', 'beta_validation', 'released');

-- CreateEnum
CREATE TYPE "FeatureStatus" AS ENUM ('suggested', 'validated', 'in_testing', 'shipped');

-- CreateEnum
CREATE TYPE "FeatureSource" AS ENUM ('manual', 'chatbot', 'ai', 'beta_feedback');

-- CreateEnum
CREATE TYPE "FeatureEnvironment" AS ENUM ('none', 'dev', 'uat', 'prod');

-- CreateEnum
CREATE TYPE "EnvironmentKind" AS ENUM ('testing', 'dev', 'uat', 'prod');

-- CreateEnum
CREATE TYPE "CollaboratorRole" AS ENUM ('dev', 'pm', 'qa', 'marketing', 'beta_tester');

-- CreateEnum
CREATE TYPE "CompensationType" AS ENUM ('equity', 'contract', 'stipend', 'volunteer');

-- CreateEnum
CREATE TYPE "CollaboratorStatus" AS ENUM ('invited', 'active', 'declined');

-- CreateEnum
CREATE TYPE "DeploymentPhase" AS ENUM ('beta', 'pilot', 'launch');

-- CreateEnum
CREATE TYPE "WaveStatus" AS ENUM ('planned', 'active', 'completed');

-- CreateEnum
CREATE TYPE "DesignThinkingStep" AS ENUM ('empathize', 'define', 'ideate', 'prototype', 'test');

-- AlterTable
ALTER TABLE "Project" ADD COLUMN     "brief" TEXT,
ADD COLUMN     "releaseVersion" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "stage" "ProjectStage" NOT NULL DEFAULT 'concept';

-- CreateTable
CREATE TABLE "ProjectTodo" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "done" BOOLEAN NOT NULL DEFAULT false,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProjectTodo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectEnvironment" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "kind" "EnvironmentKind" NOT NULL,
    "url" TEXT NOT NULL,
    "username" TEXT,
    "password" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProjectEnvironment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Feature" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" "FeatureStatus" NOT NULL DEFAULT 'suggested',
    "source" "FeatureSource" NOT NULL DEFAULT 'manual',
    "environment" "FeatureEnvironment" NOT NULL DEFAULT 'none',
    "isAi" BOOLEAN NOT NULL DEFAULT false,
    "aiMonthlyCost" INTEGER,
    "bundle" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Feature_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Collaborator" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "role" "CollaboratorRole" NOT NULL,
    "compensation" "CompensationType" NOT NULL,
    "equityPercent" DOUBLE PRECISION,
    "stipendAmount" INTEGER,
    "notes" TEXT,
    "status" "CollaboratorStatus" NOT NULL DEFAULT 'invited',
    "inviteToken" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Collaborator_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BetaWave" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phase" "DeploymentPhase" NOT NULL DEFAULT 'beta',
    "status" "WaveStatus" NOT NULL DEFAULT 'planned',
    "featureIds" TEXT[],
    "notes" TEXT,
    "feedbackToken" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BetaWave_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FeedbackEntry" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "waveId" TEXT NOT NULL,
    "featureId" TEXT NOT NULL,
    "testerName" TEXT,
    "rating" INTEGER,
    "comment" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FeedbackEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DesignThinkingNote" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "step" "DesignThinkingStep" NOT NULL,
    "notes" TEXT NOT NULL DEFAULT '',
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DesignThinkingNote_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ProjectTodo_workspaceId_idx" ON "ProjectTodo"("workspaceId");

-- CreateIndex
CREATE INDEX "ProjectTodo_projectId_idx" ON "ProjectTodo"("projectId");

-- CreateIndex
CREATE INDEX "ProjectEnvironment_workspaceId_idx" ON "ProjectEnvironment"("workspaceId");

-- CreateIndex
CREATE INDEX "ProjectEnvironment_projectId_idx" ON "ProjectEnvironment"("projectId");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectEnvironment_projectId_kind_key" ON "ProjectEnvironment"("projectId", "kind");

-- CreateIndex
CREATE INDEX "Feature_workspaceId_idx" ON "Feature"("workspaceId");

-- CreateIndex
CREATE INDEX "Feature_projectId_idx" ON "Feature"("projectId");

-- CreateIndex
CREATE UNIQUE INDEX "Collaborator_inviteToken_key" ON "Collaborator"("inviteToken");

-- CreateIndex
CREATE INDEX "Collaborator_workspaceId_idx" ON "Collaborator"("workspaceId");

-- CreateIndex
CREATE INDEX "Collaborator_projectId_idx" ON "Collaborator"("projectId");

-- CreateIndex
CREATE UNIQUE INDEX "BetaWave_feedbackToken_key" ON "BetaWave"("feedbackToken");

-- CreateIndex
CREATE INDEX "BetaWave_workspaceId_idx" ON "BetaWave"("workspaceId");

-- CreateIndex
CREATE INDEX "BetaWave_projectId_idx" ON "BetaWave"("projectId");

-- CreateIndex
CREATE INDEX "FeedbackEntry_workspaceId_idx" ON "FeedbackEntry"("workspaceId");

-- CreateIndex
CREATE INDEX "FeedbackEntry_waveId_idx" ON "FeedbackEntry"("waveId");

-- CreateIndex
CREATE INDEX "DesignThinkingNote_workspaceId_idx" ON "DesignThinkingNote"("workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "DesignThinkingNote_projectId_step_key" ON "DesignThinkingNote"("projectId", "step");

-- AddForeignKey
ALTER TABLE "ProjectTodo" ADD CONSTRAINT "ProjectTodo_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectTodo" ADD CONSTRAINT "ProjectTodo_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectEnvironment" ADD CONSTRAINT "ProjectEnvironment_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectEnvironment" ADD CONSTRAINT "ProjectEnvironment_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Feature" ADD CONSTRAINT "Feature_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Feature" ADD CONSTRAINT "Feature_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Collaborator" ADD CONSTRAINT "Collaborator_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Collaborator" ADD CONSTRAINT "Collaborator_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BetaWave" ADD CONSTRAINT "BetaWave_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BetaWave" ADD CONSTRAINT "BetaWave_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FeedbackEntry" ADD CONSTRAINT "FeedbackEntry_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FeedbackEntry" ADD CONSTRAINT "FeedbackEntry_waveId_fkey" FOREIGN KEY ("waveId") REFERENCES "BetaWave"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DesignThinkingNote" ADD CONSTRAINT "DesignThinkingNote_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DesignThinkingNote" ADD CONSTRAINT "DesignThinkingNote_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
