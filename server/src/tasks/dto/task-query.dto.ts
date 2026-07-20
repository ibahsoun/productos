import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { TaskStatus } from '@prisma/client';

/** List filters for tasks (by project, status, assignee). */
export class TaskQueryDto {
  @ApiPropertyOptional({ description: 'Only tasks in this project.' })
  @IsOptional()
  @IsString()
  projectId?: string;

  @ApiPropertyOptional({ enum: TaskStatus })
  @IsOptional()
  @IsEnum(TaskStatus)
  status?: TaskStatus;

  @ApiPropertyOptional({ description: 'Only tasks assigned to this TeamMember.' })
  @IsOptional()
  @IsString()
  assigneeId?: string;
}
