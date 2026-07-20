import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

/** Payload to create a competitor. */
export class CreateCompetitorDto {
  @ApiProperty({ example: 'Linear' })
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({ example: 'https://linear.app' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  website?: string;

  @ApiPropertyOptional({ example: 'Free / Pro $12/mo / Team $49/mo' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  pricing?: string;

  @ApiPropertyOptional({
    type: [String],
    example: ['Issue tracking', 'Roadmaps'],
    description: 'Their notable features, for the comparison matrix.',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  @MaxLength(200, { each: true })
  features?: string[];

  @ApiPropertyOptional({ example: 'Very fast UI, strong brand.' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  strengths?: string;

  @ApiPropertyOptional({ example: 'No self-hosting option.' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  weaknesses?: string;

  @ApiPropertyOptional({ example: 'Watch their changelog for pricing moves.' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}
