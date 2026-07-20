import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DeploymentPhase, WaveStatus } from '@prisma/client';

/** Reduced public shape of one feature under test (no status/costs/order). */
export class PublicFeedbackFeatureDto {
  @ApiProperty({ example: 'feat_1' }) id!: string;
  @ApiProperty({ example: 'Guided onboarding' }) title!: string;
  @ApiPropertyOptional() description?: string;
}

/**
 * Reduced public shape of a feedback wave — only what a tester needs; never exposes
 * workspace ids, other tokens or internal feature metadata.
 */
export class PublicFeedbackWaveDto {
  @ApiProperty({ example: 'Apollo Revamp' }) projectName!: string;
  @ApiProperty({ example: 'Wave 1 — core flows' }) waveName!: string;
  @ApiProperty({ enum: DeploymentPhase, example: 'beta' }) phase!: DeploymentPhase;
  @ApiProperty({ enum: WaveStatus, example: 'active' }) status!: WaveStatus;
  @ApiProperty({ type: [PublicFeedbackFeatureDto] }) features!: PublicFeedbackFeatureDto[];
}

/** Result of a public feedback submission. */
export class FeedbackSubmittedDto {
  @ApiProperty({ example: 3 }) submitted!: number;
}
