import { Module } from '@nestjs/common';
import { TasksModule } from '../tasks/tasks.module';
import { GithubController } from './github.controller';
import { GithubService } from './github.service';

/**
 * GitHub → tasks integration. Reuses TasksService for the write path so generated
 * tasks get real keys ("AR-102") and the same tenancy checks as manual ones.
 */
@Module({
  imports: [TasksModule],
  controllers: [GithubController],
  providers: [GithubService],
})
export class GithubModule {}
