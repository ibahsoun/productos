import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

/**
 * Payload to import a project from a markdown brief (project.md / design.md).
 * The markdown is parsed for a title, description, "## Features" bullets and
 * "## Todos" checkboxes, and stored verbatim as the project brief.
 */
export class ImportProjectDto {
  @ApiProperty({ description: 'The full markdown of project.md / design.md.' })
  @IsString()
  @MinLength(1)
  @MaxLength(100_000)
  markdown!: string;

  @ApiPropertyOptional({ description: 'Override the project name parsed from the markdown.' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  name?: string;
}
