-- CreateEnum
CREATE TYPE "MeetingTopic" AS ENUM ('vision', 'finance', 'marketing', 'product', 'operations', 'other');

-- AlterTable
ALTER TABLE "MeetingNote" ADD COLUMN     "topic" "MeetingTopic" NOT NULL DEFAULT 'other',
ALTER COLUMN "projectId" DROP NOT NULL;

