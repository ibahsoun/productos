import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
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
// Prisma enums are generated to mirror @productos/shared's ProjectStatus/Priority
// exactly, and are runtime objects (the ESM-only shared pkg can't be require()'d from
// the CJS server). Same string values either way.
import { Priority, ProjectStage, ProjectStatus } from '@prisma/client';

/** Payload to create a project. Enum values mirror @productos/shared exactly. */
export class CreateProjectDto {
  @ApiProperty({ example: 'Apollo Revamp' })
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  name!: string;

  @ApiProperty({ example: 'Cross-functional initiative for Neural Bridge.' })
  @IsString()
  @MaxLength(2000)
  description!: string;

  @ApiProperty({ enum: ProjectStatus, example: 'active' })
  @IsEnum(ProjectStatus)
  status!: ProjectStatus;

  @ApiProperty({ enum: Priority, example: 'high' })
  @IsEnum(Priority)
  priority!: Priority;

  @ApiProperty({ minimum: 0, maximum: 100, example: 40 })
  @IsInt()
  @Min(0)
  @Max(100)
  progress!: number;

  @ApiPropertyOptional({ enum: ProjectStage, example: 'concept', default: 'concept' })
  @IsOptional()
  @IsEnum(ProjectStage)
  stage?: ProjectStage;

  @ApiPropertyOptional({ minimum: 0, example: 1, description: '0 while unreleased; 1, 2, 3… once released.' })
  @IsOptional()
  @IsInt()
  @Min(0)
  releaseVersion?: number;

  @ApiPropertyOptional({ description: 'Markdown brief (project.md / design.md).' })
  @IsOptional()
  @IsString()
  @MaxLength(100_000)
  brief?: string;

  @ApiProperty({ description: 'TeamMember id of the project lead.', example: 'tm_2' })
  @IsString()
  @MinLength(1)
  leadId!: string;

  @ApiPropertyOptional({ type: [String], description: 'TeamMember ids.', example: ['tm_2', 'tm_4'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  memberIds?: string[];

  @ApiProperty({ format: 'date-time', example: '2024-03-01T09:00:00.000Z' })
  @IsISO8601()
  startDate!: string;

  @ApiProperty({ format: 'date-time', example: '2024-09-01T09:00:00.000Z' })
  @IsISO8601()
  dueDate!: string;
}
