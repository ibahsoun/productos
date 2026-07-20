import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { RoadmapStatus } from '@prisma/client';

/**
 * Roadmap item response shape. Matches the @productos/shared `RoadmapItem` interface
 * exactly — ISO date strings and the same enum strings — so the client types line up 1:1.
 */
export class RoadmapItemDto {
  @ApiProperty({ example: 'rm_1' }) id!: string;
  @ApiProperty({ example: 'GA release' }) title!: string;
  @ApiPropertyOptional() description?: string;
  @ApiProperty({ enum: RoadmapStatus, example: 'planned' }) status!: RoadmapStatus;
  @ApiProperty({ example: 'Q3 2024' }) quarter!: string;
  @ApiProperty({ format: 'date-time' }) startDate!: string;
  @ApiProperty({ format: 'date-time' }) endDate!: string;
  @ApiProperty({ example: 0 }) progress!: number;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
}
