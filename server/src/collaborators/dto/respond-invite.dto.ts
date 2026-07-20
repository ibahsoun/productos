import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';
import { CollaboratorRole, CollaboratorStatus, CompensationType } from '@prisma/client';

/** Public invite response payload: accept or decline. */
export class RespondInviteDto {
  @ApiProperty({ example: true })
  @IsBoolean()
  accept!: boolean;
}

/**
 * Reduced public shape of an invite — deliberately excludes the email, ids and any
 * other rows' tokens; only what the invited person needs to decide.
 */
export class PublicInviteDto {
  @ApiProperty({ example: 'Apollo Revamp' }) projectName!: string;
  @ApiProperty({ example: 'Dana Fields' }) name!: string;
  @ApiProperty({ enum: CollaboratorRole, example: 'dev' }) role!: CollaboratorRole;
  @ApiProperty({ enum: CompensationType, example: 'equity' }) compensation!: CompensationType;
  @ApiPropertyOptional({ example: 1.5 }) equityPercent?: number;
  @ApiPropertyOptional({ example: 500 }) stipendAmount?: number;
  @ApiProperty({ enum: CollaboratorStatus, example: 'invited' }) status!: CollaboratorStatus;
}

/** Result of responding to an invite. */
export class InviteStatusDto {
  @ApiProperty({ enum: CollaboratorStatus, example: 'active' }) status!: CollaboratorStatus;
}
