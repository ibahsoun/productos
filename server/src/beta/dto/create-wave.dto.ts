import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
// Prisma enums mirror @productos/shared's exactly and are runtime objects.
import { DeploymentPhase } from '@prisma/client';

/** Payload to create a beta wave. */
export class CreateWaveDto {
  @ApiProperty({ example: 'Wave 1 — core flows' })
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({ enum: DeploymentPhase, example: 'beta', default: 'beta' })
  @IsOptional()
  @IsEnum(DeploymentPhase)
  phase?: DeploymentPhase;

  @ApiPropertyOptional({ example: 'Focus on onboarding + billing.' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  @ApiPropertyOptional({
    type: [String],
    example: ['feat_1', 'feat_2'],
    description: 'Feature ids under test; unknown/foreign ids are silently dropped.',
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  featureIds?: string[];
}
