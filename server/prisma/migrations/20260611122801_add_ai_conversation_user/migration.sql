-- AlterTable
ALTER TABLE "AiConversation" ADD COLUMN     "userId" TEXT;

-- CreateIndex
CREATE INDEX "AiConversation_workspaceId_userId_idx" ON "AiConversation"("workspaceId", "userId");
