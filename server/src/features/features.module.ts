import { Module } from '@nestjs/common';
import { FeaturesController } from './features.controller';
import { FeaturesService } from './features.service';

/** Product features feature-module. PrismaService comes from the global PrismaModule. */
@Module({
  controllers: [FeaturesController],
  providers: [FeaturesService],
})
export class FeaturesModule {}
