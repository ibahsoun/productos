import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
// Prisma enums mirror @productos/shared exactly and are runtime objects.
import { FeatureEnvironment, FeatureSource, FeatureStatus } from '@prisma/client';

/** Payload to create a feature. Enum values mirror @productos/shared exactly. */
export class CreateFeatureDto {
  @ApiProperty({ example: 'Realtime dashboards' })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title!: string;

  @ApiPropertyOptional({ example: 'Live-updating charts for key metrics.' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiPropertyOptional({ enum: FeatureStatus, example: 'suggested', default: 'suggested' })
  @IsOptional()
  @IsEnum(FeatureStatus)
  status?: FeatureStatus;

  @ApiPropertyOptional({ enum: FeatureSource, example: 'manual', default: 'manual' })
  @IsOptional()
  @IsEnum(FeatureSource)
  source?: FeatureSource;

  @ApiPropertyOptional({ enum: FeatureEnvironment, example: 'none', default: 'none' })
  @IsOptional()
  @IsEnum(FeatureEnvironment)
  environment?: FeatureEnvironment;

  @ApiPropertyOptional({ example: false, default: false })
  @IsOptional()
  @IsBoolean()
  isAi?: boolean;

  @ApiPropertyOptional({
    minimum: 0,
    example: 120,
    description: 'Estimated monthly model cost (whole currency units) when `isAi`.',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  aiMonthlyCost?: number;

  @ApiPropertyOptional({ example: 'Pro', description: 'Bundle/plan tag for packaging offers.' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  bundle?: string;

  @ApiPropertyOptional({ example: 'v1.0.0', description: 'Release version this feature is targeted for.' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  targetVersion?: string;
}
