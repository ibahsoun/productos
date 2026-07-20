import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EnvironmentKind } from '@prisma/client';

/**
 * ProjectEnvironment response shape. Matches the @productos/shared `ProjectEnvironment`
 * interface exactly — ISO date strings, optionals omitted when null.
 */
export class ProjectEnvironmentDto {
  @ApiProperty({ example: 'penv_1' }) id!: string;
  @ApiProperty({ example: 'proj_1' }) projectId!: string;
  @ApiProperty({ enum: EnvironmentKind, example: 'dev' }) kind!: EnvironmentKind;
  @ApiProperty({ example: 'https://dev.example.com' }) url!: string;
  @ApiPropertyOptional({ example: 'tester@example.com' }) username?: string;
  @ApiPropertyOptional({ example: 'demo-password' }) password?: string;
  @ApiPropertyOptional({ example: 'Resets nightly.' }) notes?: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
}
