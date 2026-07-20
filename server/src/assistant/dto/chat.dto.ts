import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

/** Body for POST /assistant/chat. Streams the reply back as Server-Sent Events. */
export class ChatDto {
  @ApiPropertyOptional({
    description: 'Existing conversation id. Omit (or pass an unknown id) to start a new one.',
    example: 'conv_abc123',
  })
  @IsOptional()
  @IsString()
  conversationId?: string;

  @ApiProperty({ description: 'The user message.', example: 'Generate tasks from a product idea.' })
  @IsString()
  @MinLength(1)
  @MaxLength(8000)
  content!: string;

  @ApiPropertyOptional({
    description: 'What the user is currently viewing (page/project) — grounds the reply.',
    example: 'Project: PlantPal — Features tab',
  })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  context?: string;
}
