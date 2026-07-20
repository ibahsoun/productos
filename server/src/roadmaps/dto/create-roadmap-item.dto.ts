import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsISO8601,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
// Prisma enum mirrors @productos/shared's RoadmapStatus exactly and is a runtime object
// (the ESM-only shared pkg can't be require()'d from the CJS server).
import { RoadmapStatus } from '@prisma/client';

/** Payload to create a roadmap item. Enum values mirror @productos/shared exactly. */
export class CreateRoadmapItemDto {
  @ApiProperty({ example: 'GA release' })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title!: string;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string | null;

  @ApiProperty({ enum: RoadmapStatus, example: 'planned' })
  @IsEnum(RoadmapStatus)
  status!: RoadmapStatus;

  @ApiProperty({ description: 'e.g. "Q3 2024".', example: 'Q3 2024' })
  @IsString()
  @MinLength(1)
  @MaxLength(20)
  quarter!: string;

  @ApiProperty({ format: 'date-time', example: '2024-05-01T09:00:00.000Z' })
  @IsISO8601()
  startDate!: string;

  @ApiProperty({ format: 'date-time', example: '2024-08-01T09:00:00.000Z' })
  @IsISO8601()
  endDate!: string;

  @ApiProperty({ minimum: 0, maximum: 100, example: 0 })
  @IsInt()
  @Min(0)
  @Max(100)
  progress!: number;
}
