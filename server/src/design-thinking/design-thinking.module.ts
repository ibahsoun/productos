import { Module } from '@nestjs/common';
import { DesignThinkingController } from './design-thinking.controller';
import { DesignThinkingService } from './design-thinking.service';

/** Design-thinking notes feature. PrismaService comes from the global PrismaModule. */
@Module({
  controllers: [DesignThinkingController],
  providers: [DesignThinkingService],
})
export class DesignThinkingModule {}
