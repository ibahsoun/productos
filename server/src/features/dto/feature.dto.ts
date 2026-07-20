import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { FeatureEnvironment, FeatureSource, FeatureStatus } from '@prisma/client';

/**
 * Feature response shape. Matches the @productos/shared `Feature` interface exactly —
 * ISO date strings, optionals omitted when null.
 */
export class FeatureDto {
  @ApiProperty({ example: 'feat_1' }) id!: string;
  @ApiProperty({ example: 'proj_1' }) projectId!: string;
  @ApiProperty({ example: 'Realtime dashboards' }) title!: string;
  @ApiPropertyOptional({ example: 'Live-updating charts for key metrics.' }) description?: string;
  @ApiProperty({ enum: FeatureStatus, example: 'suggested' }) status!: FeatureStatus;
  @ApiProperty({ enum: FeatureSource, example: 'manual' }) source!: FeatureSource;
  @ApiProperty({ enum: FeatureEnvironment, example: 'none' }) environment!: FeatureEnvironment;
  @ApiProperty({ example: false }) isAi!: boolean;
  @ApiPropertyOptional({ minimum: 0, example: 120 }) aiMonthlyCost?: number;
  @ApiPropertyOptional({ example: 'Pro' }) bundle?: string;
  @ApiPropertyOptional({ example: 'v1.0.0' }) targetVersion?: string;
  @ApiProperty({ example: 0 }) order!: number;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
}
