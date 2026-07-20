import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Document response shape. Matches the @productos/shared `Document` interface
 * exactly — ISO date strings, no workspaceId.
 */
export class DocumentDto {
  @ApiProperty({ example: 'doc_1' }) id!: string;
  @ApiProperty({ example: 'Company handbook' }) title!: string;
  @ApiProperty({ example: 'Welcome aboard.', description: 'First content line, ≤160 chars.' })
  excerpt!: string;
  @ApiPropertyOptional({ example: '# Handbook\nWelcome aboard.', description: 'Markdown body.' })
  content?: string;
  @ApiProperty({ example: 'user_1' }) authorId!: string;
  @ApiPropertyOptional({ example: undefined, description: 'Always absent for shared documents.' })
  projectId?: string;
  @ApiProperty({ type: [String], example: ['onboarding', 'policy'] }) tags!: string[];
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
}
