import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DeploymentPhase, WaveStatus } from '@prisma/client';

/**
 * BetaWave response shape. Matches @productos/shared `BetaWave` exactly — ISO date
 * strings, same enum strings, no workspaceId.
 */
export class WaveDto {
  @ApiProperty({ example: 'wave_1' }) id!: string;
  @ApiProperty({ example: 'proj_1' }) projectId!: string;
  @ApiProperty({ example: 'Wave 1 — core flows' }) name!: string;
  @ApiProperty({ enum: DeploymentPhase, example: 'beta' }) phase!: DeploymentPhase;
  @ApiProperty({ enum: WaveStatus, example: 'planned' }) status!: WaveStatus;
  @ApiProperty({ type: [String], example: ['feat_1', 'feat_2'] }) featureIds!: string[];
  @ApiPropertyOptional() notes?: string;
  @ApiProperty({ description: 'Share /feedback/<token> with testers.' }) feedbackToken!: string;
  @ApiProperty({ example: 0 }) order!: number;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
}

/** FeedbackEntry response shape. Matches @productos/shared `FeedbackEntry` exactly. */
export class FeedbackEntryDto {
  @ApiProperty({ example: 'fbe_1' }) id!: string;
  @ApiProperty({ example: 'wave_1' }) waveId!: string;
  @ApiProperty({ example: 'feat_1' }) featureId!: string;
  @ApiPropertyOptional({ example: 'Sam' }) testerName?: string;
  @ApiPropertyOptional({ minimum: 1, maximum: 5, example: 4 }) rating?: number;
  @ApiProperty({ example: 'Onboarding felt smooth.' }) comment!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
}
