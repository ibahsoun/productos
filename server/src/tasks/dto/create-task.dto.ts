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
// Prisma enums mirror @productos/shared's TaskStatus/Priority exactly and are runtime
// objects (the ESM-only shared pkg can't be require()'d from the CJS server).
import { Priority, TaskStatus } from '@prisma/client';

/**
 * Payload to create a task. The human-facing `key` (e.g. "NB-101") is derived
 * server-side from the parent project's product, not supplied by the client.
 * Nullable optionals also support clearing on PATCH (PartialType picks them up).
 */
export class CreateTaskDto {
  @ApiProperty({ description: 'Parent project id (must belong to your workspace).', example: 'proj_1' })
  @IsString()
  @MinLength(1)
  projectId!: string;

  @ApiProperty({ example: 'Implement auth flow' })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title!: string;

  @ApiProperty({ enum: TaskStatus, example: 'todo' })
  @IsEnum(TaskStatus)
  status!: TaskStatus;

  @ApiProperty({ enum: Priority, example: 'medium' })
  @IsEnum(Priority)
  priority!: Priority;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  description?: string | null;

  @ApiPropertyOptional({ description: 'TeamMember id.', example: 'tm_4', nullable: true })
  @IsOptional()
  @IsString()
  assigneeId?: string | null;

  @ApiPropertyOptional({ description: 'TeamMember id.', example: 'tm_2', nullable: true })
  @IsOptional()
  @IsString()
  reporterId?: string | null;

  @ApiPropertyOptional({ type: [String], example: ['frontend', 'bug'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  labels?: string[];

  @ApiPropertyOptional({ minimum: 0, example: 8, nullable: true })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100000)
  estimatedHours?: number | null;

  @ApiPropertyOptional({ minimum: 0, example: 0, nullable: true })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100000)
  loggedHours?: number | null;

  @ApiPropertyOptional({ format: 'date-time', nullable: true })
  @IsOptional()
  @IsISO8601()
  dueDate?: string | null;
}
