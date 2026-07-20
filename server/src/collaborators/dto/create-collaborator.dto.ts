import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
// Prisma enums mirror @productos/shared's exactly and are runtime objects.
import { CollaboratorRole, CompensationType } from '@prisma/client';

/** Payload to invite a collaborator to a project. */
export class CreateCollaboratorDto {
  @ApiProperty({ example: 'Dana Fields' })
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  name!: string;

  @ApiProperty({ example: 'dana@example.com' })
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ enum: CollaboratorRole, example: 'dev' })
  @IsEnum(CollaboratorRole)
  role!: CollaboratorRole;

  @ApiProperty({ enum: CompensationType, example: 'equity' })
  @IsEnum(CompensationType)
  compensation!: CompensationType;

  @ApiPropertyOptional({ minimum: 0, maximum: 100, example: 1.5, description: 'Percent equity when compensation = equity.' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  equityPercent?: number;

  @ApiPropertyOptional({ minimum: 0, example: 500, description: 'Monthly amount (whole currency units) when compensation = contract/stipend.' })
  @IsOptional()
  @IsInt()
  @Min(0)
  stipendAmount?: number;

  @ApiPropertyOptional({ example: 'Owns the mobile app.' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}
