import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

/** One tester's take on one feature of the wave. */
export class SubmitFeedbackEntryDto {
  @ApiProperty({ example: 'feat_1', description: 'Must be one of the wave’s featureIds.' })
  @IsString()
  @MinLength(1)
  featureId!: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 5, example: 4 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  rating?: number;

  @ApiProperty({ example: 'Onboarding felt smooth.' })
  @IsString()
  @MinLength(1)
  @MaxLength(5000)
  comment!: string;
}

/** Public feedback submission for a wave (looked up by its feedback token). */
export class SubmitFeedbackDto {
  @ApiPropertyOptional({ example: 'Sam' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  testerName?: string;

  @ApiProperty({ type: [SubmitFeedbackEntryDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SubmitFeedbackEntryDto)
  entries!: SubmitFeedbackEntryDto[];
}
