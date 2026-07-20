import { Module } from '@nestjs/common';
import { CollaboratorsController } from './collaborators.controller';
import { PublicInvitesController } from './public-invites.controller';
import { CollaboratorsService } from './collaborators.service';

/**
 * Collaborators feature: authed CRUD under projects/:projectId/collaborators plus the
 * public invite accept/decline endpoints. PrismaService comes from the global PrismaModule.
 */
@Module({
  controllers: [CollaboratorsController, PublicInvitesController],
  providers: [CollaboratorsService],
})
export class CollaboratorsModule {}
