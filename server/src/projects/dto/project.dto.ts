import { ApiProperty } from '@nestjs/swagger';
import { Priority, ProjectStatus } from '@prisma/client';

/**
 * Project response shape. Matches the @productos/shared `Project` interface exactly —
 * ISO date strings and the same enum strings — so the client types line up 1:1.
 */
export class ProjectDto {
  @ApiProperty({ example: 'proj_1' }) id!: string;
  @ApiProperty({ example: 'Apollo Revamp' }) name!: string;
  @ApiProperty() description!: string;
  @ApiProperty({ enum: ProjectStatus, example: 'active' }) status!: ProjectStatus;
  @ApiProperty({ enum: Priority, example: 'high' }) priority!: Priority;
  @ApiProperty({ example: 40 }) progress!: number;
  @ApiProperty({ example: 'tm_2' }) leadId!: string;
  @ApiProperty({ type: [String], example: ['tm_2', 'tm_4'] }) memberIds!: string[];
  @ApiProperty({ format: 'date-time' }) startDate!: string;
  @ApiProperty({ format: 'date-time' }) dueDate!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
}
