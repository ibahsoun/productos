import { Module } from '@nestjs/common';
import { OrgMeetingsController } from './org-meetings.controller';
import { OrgMeetingsService } from './org-meetings.service';
import { SharedDocumentsController } from './shared-documents.controller';
import { SharedDocumentsService } from './shared-documents.service';

/**
 * Shared Space: organization-level (workspace-wide) content that is not tied to
 * any project — org meetings and shared documents. PrismaService comes from the
 * global PrismaModule.
 */
@Module({
  controllers: [OrgMeetingsController, SharedDocumentsController],
  providers: [OrgMeetingsService, SharedDocumentsService],
})
export class SharedSpaceModule {}
