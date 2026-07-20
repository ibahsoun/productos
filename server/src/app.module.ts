import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { HealthModule } from './health/health.module';
import { AuthModule } from './auth/auth.module';
import { ProjectsModule } from './projects/projects.module';
import { TasksModule } from './tasks/tasks.module';
import { RoadmapsModule } from './roadmaps/roadmaps.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { AssistantModule } from './assistant/assistant.module';
import { TodosModule } from './todos/todos.module';
import { EnvironmentsModule } from './environments/environments.module';
import { FeaturesModule } from './features/features.module';
import { DesignThinkingModule } from './design-thinking/design-thinking.module';
import { CollaboratorsModule } from './collaborators/collaborators.module';
import { BetaModule } from './beta/beta.module';
import { ProjectAiModule } from './project-ai/project-ai.module';
import { CompetitorsModule } from './competitors/competitors.module';
import { MarketingModule } from './marketing/marketing.module';
import { MeetingsModule } from './meetings/meetings.module';
import { FinanceModule } from './finance/finance.module';
import { SharedSpaceModule } from './shared-space/shared-space.module';
import { GithubModule } from './github/github.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    ProjectsModule,
    TasksModule,
    RoadmapsModule,
    DashboardModule,
    AssistantModule,
    TodosModule,
    EnvironmentsModule,
    FeaturesModule,
    DesignThinkingModule,
    CollaboratorsModule,
    BetaModule,
    ProjectAiModule,
    CompetitorsModule,
    MarketingModule,
    MeetingsModule,
    FinanceModule,
    SharedSpaceModule,
    GithubModule,
    HealthModule,
  ],
})
export class AppModule {}
