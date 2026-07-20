import { Module } from '@nestjs/common';
import { WavesController } from './waves.controller';
import { FeedbackController } from './feedback.controller';
import { PublicFeedbackController } from './public-feedback.controller';
import { BetaService } from './beta.service';

/**
 * Beta rollout feature: authed wave CRUD + feedback listing under projects/:projectId,
 * plus the public tester feedback endpoints. PrismaService comes from the global
 * PrismaModule.
 */
@Module({
  controllers: [WavesController, FeedbackController, PublicFeedbackController],
  providers: [BetaService],
})
export class BetaModule {}
