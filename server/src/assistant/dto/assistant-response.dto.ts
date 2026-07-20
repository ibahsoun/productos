import { ApiProperty } from '@nestjs/swagger';

/** Conversation as serialized to the client (matches @productos/shared AiConversation). */
export class ConversationDto {
  @ApiProperty({ example: 'conv_abc123' }) id!: string;
  @ApiProperty({ example: 'Analyze sprint delays' }) title!: string;
  @ApiProperty({ format: 'date-time' }) lastMessageAt!: string;
  @ApiProperty({ example: 4 }) messageCount!: number;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
}

/** Message as serialized to the client (matches @productos/shared AiMessage). */
export class MessageDto {
  @ApiProperty({ example: 'msg_abc123' }) id!: string;
  @ApiProperty({ example: 'conv_abc123' }) conversationId!: string;
  @ApiProperty({ enum: ['user', 'assistant'], example: 'assistant' }) role!: 'user' | 'assistant';
  @ApiProperty() content!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
}
