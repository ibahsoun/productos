import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { CollaboratorStatus } from '@prisma/client';
import { CreateCollaboratorDto } from './create-collaborator.dto';

/** All create fields, each optional, plus the lifecycle status. */
export class UpdateCollaboratorDto extends PartialType(CreateCollaboratorDto) {
  @ApiPropertyOptional({ enum: CollaboratorStatus, example: 'active' })
  @IsOptional()
  @IsEnum(CollaboratorStatus)
  status?: CollaboratorStatus;
}
