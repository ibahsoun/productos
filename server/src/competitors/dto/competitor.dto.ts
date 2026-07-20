import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Competitor response shape. Matches the @productos/shared `Competitor` interface
 * exactly — ISO date strings, optionals omitted when null.
 */
export class CompetitorDto {
  @ApiProperty({ example: 'comp_1' }) id!: string;
  @ApiProperty({ example: 'proj_1' }) projectId!: string;
  @ApiProperty({ example: 'Linear' }) name!: string;
  @ApiPropertyOptional({ example: 'https://linear.app' }) website?: string;
  @ApiPropertyOptional({ example: 'Free / Pro $12/mo / Team $49/mo' }) pricing?: string;
  @ApiProperty({ type: [String], example: ['Issue tracking', 'Roadmaps'] }) features!: string[];
  @ApiPropertyOptional({ example: 'Very fast UI, strong brand.' }) strengths?: string;
  @ApiPropertyOptional({ example: 'No self-hosting option.' }) weaknesses?: string;
  @ApiPropertyOptional({ example: 'Watch their changelog for pricing moves.' }) notes?: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
}
