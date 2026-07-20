import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CollaboratorRole, CollaboratorStatus, CompensationType } from '@prisma/client';

/**
 * Collaborator response shape. Matches @productos/shared `Collaborator` exactly —
 * ISO date strings, same enum strings, no workspaceId.
 */
export class CollaboratorDto {
  @ApiProperty({ example: 'collab_1' }) id!: string;
  @ApiProperty({ example: 'proj_1' }) projectId!: string;
  @ApiProperty({ example: 'Dana Fields' }) name!: string;
  @ApiProperty({ example: 'dana@example.com' }) email!: string;
  @ApiProperty({ enum: CollaboratorRole, example: 'dev' }) role!: CollaboratorRole;
  @ApiProperty({ enum: CompensationType, example: 'equity' }) compensation!: CompensationType;
  @ApiPropertyOptional({ example: 1.5 }) equityPercent?: number;
  @ApiPropertyOptional({ example: 500 }) stipendAmount?: number;
  @ApiPropertyOptional() notes?: string;
  @ApiProperty({ enum: CollaboratorStatus, example: 'invited' }) status!: CollaboratorStatus;
  @ApiProperty({ description: 'Share /invite/<token> for the person to accept.' }) inviteToken!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
}
