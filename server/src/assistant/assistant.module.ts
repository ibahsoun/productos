import { Module } from '@nestjs/common';
import { AssistantController } from './assistant.controller';
import { AssistantService } from './assistant.service';

/** AI Assistant feature. PrismaService comes from the global PrismaModule; ConfigService is global. */
@Module({
  controllers: [AssistantController],
  providers: [AssistantService],
})
export class AssistantModule {}
