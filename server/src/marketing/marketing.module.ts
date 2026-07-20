import { Module } from '@nestjs/common';
import { MarketingController } from './marketing.controller';
import { MarketingService } from './marketing.service';

/** Marketing feature (collaborations + growth offers). PrismaService comes from the global PrismaModule. */
@Module({
  controllers: [MarketingController],
  providers: [MarketingService],
})
export class MarketingModule {}
