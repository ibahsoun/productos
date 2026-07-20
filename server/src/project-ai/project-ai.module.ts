import { Module } from '@nestjs/common';
import { ProjectAiController } from './project-ai.controller';
import { ProjectAiService } from './project-ai.service';

/**
 * Project-scoped AI helpers (suggest-features, bundle-split, feature-chat).
 * PrismaService comes from the global PrismaModule; ConfigService from the global
 * ConfigModule — the Anthropic key never leaves the server.
 */
@Module({
  controllers: [ProjectAiController],
  providers: [ProjectAiService],
})
export class ProjectAiModule {}
