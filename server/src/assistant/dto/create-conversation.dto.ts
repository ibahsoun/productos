import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateConversationDto {
  @ApiPropertyOptional({ description: 'Conversation title; defaults to "New conversation".' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  title?: string;
}
