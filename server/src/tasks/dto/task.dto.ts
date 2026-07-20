import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Priority, TaskStatus } from '@prisma/client';

/**
 * Task response shape. Matches the @productos/shared `Task` interface exactly — ISO
 * date strings, same enum strings, optional fields omitted (not null) — so the client
 * types line up 1:1.
 */
export class TaskDto {
  @ApiProperty({ example: 'task_1' }) id!: string;
  @ApiProperty({ example: 'NB-101' }) key!: string;
  @ApiProperty({ example: 'proj_1' }) projectId!: string;
  @ApiProperty({ example: 'Implement auth flow' }) title!: string;
  @ApiPropertyOptional() description?: string;
  @ApiProperty({ enum: TaskStatus, example: 'todo' }) status!: TaskStatus;
  @ApiProperty({ enum: Priority, example: 'medium' }) priority!: Priority;
  @ApiPropertyOptional({ example: 'tm_4' }) assigneeId?: string;
  @ApiPropertyOptional({ example: 'tm_2' }) reporterId?: string;
  @ApiProperty({ type: [String], example: ['frontend'] }) labels!: string[];
  @ApiPropertyOptional({ example: 8 }) estimatedHours?: number;
  @ApiPropertyOptional({ example: 4 }) loggedHours?: number;
  @ApiPropertyOptional({ format: 'date-time' }) dueDate?: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
}
