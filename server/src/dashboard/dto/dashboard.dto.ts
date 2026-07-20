import { ApiProperty } from '@nestjs/swagger';

export class DashboardStatsDto {
  @ApiProperty({ example: 4 }) activeProjects!: number;
  @ApiProperty({ example: 12 }) tasksInProgress!: number;
  @ApiProperty({ example: 45 }) openTasks!: number;
  @ApiProperty({ example: 15 }) completedTasks!: number;
  @ApiProperty({ example: 7 }) openBugs!: number;
  @ApiProperty({ example: 54000, description: 'Sum of active-customer MRR.' }) monthlyRevenue!: number;
}

export class ProjectProgressSeriesDto {
  @ApiProperty({
    description: 'Per-month points keyed by project name, e.g. { label: "Jan", "Apollo Revamp": 40 }.',
    type: 'array',
    items: { type: 'object', additionalProperties: true },
  })
  data!: Array<Record<string, number | string>>;

  @ApiProperty({ type: [String], description: 'Project names plotted (the top 3 by progress).' })
  keys!: string[];
}

export class TasksCompletedPointDto {
  @ApiProperty({ example: 'Jul' }) label!: string;
  @ApiProperty({ example: 11 }) completed!: number;
}

export class RevenuePointDto {
  @ApiProperty({ example: 'Jul' }) label!: string;
  @ApiProperty({ example: 54000 }) revenue!: number;
}

export class DashboardChartsDto {
  @ApiProperty({ type: ProjectProgressSeriesDto }) projectProgress!: ProjectProgressSeriesDto;
  @ApiProperty({ type: [TasksCompletedPointDto] }) tasksCompleted!: TasksCompletedPointDto[];
  @ApiProperty({ type: [RevenuePointDto] }) revenue!: RevenuePointDto[];
}

export class DeadlineItemDto {
  @ApiProperty({ example: 'proj_1' }) id!: string;
  @ApiProperty({ example: 'Apollo Revamp' }) label!: string;
  @ApiProperty({ enum: ['Project', 'Roadmap'], example: 'Project' }) kind!: 'Project' | 'Roadmap';
  @ApiProperty({ format: 'date-time' }) date!: string;
}

export class WeakestProjectDto {
  @ApiProperty({ example: 'Apollo Revamp' }) name!: string;
  @ApiProperty({ example: 18 }) progress!: number;
}

export class AiSignalsDto {
  @ApiProperty({ type: WeakestProjectDto, nullable: true }) weakestProject!: WeakestProjectDto | null;
  @ApiProperty({ example: 2 }) criticalOpenBugs!: number;
  @ApiProperty({ example: 54000 }) totalMrr!: number;
  @ApiProperty({ example: 8 }) customerCount!: number;
}

/**
 * The whole dashboard payload. Activity/latestBugs/priorityTasks carry the exact
 * @productos/shared Activity/Bug/Task shapes (documented as generic objects here).
 */
export class DashboardResponseDto {
  @ApiProperty({ type: DashboardStatsDto }) stats!: DashboardStatsDto;
  @ApiProperty({ type: DashboardChartsDto }) charts!: DashboardChartsDto;
  @ApiProperty({ type: 'array', items: { type: 'object' }, description: 'Activity[] (shared shape).' })
  activity!: unknown[];
  @ApiProperty({ type: 'array', items: { type: 'object' }, description: 'Bug[] (shared shape), latest 5.' })
  latestBugs!: unknown[];
  @ApiProperty({ type: 'array', items: { type: 'object' }, description: 'Task[] (shared shape), top 5.' })
  priorityTasks!: unknown[];
  @ApiProperty({ type: [DeadlineItemDto] }) upcomingDeadlines!: DeadlineItemDto[];
  @ApiProperty({ type: AiSignalsDto }) aiSignals!: AiSignalsDto;
}
