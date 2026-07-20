import { ApiProperty } from '@nestjs/swagger';
import { MeetingAudience, MeetingTopic } from '@prisma/client';

/**
 * MeetingNote response shape. Matches the @productos/shared `MeetingNote` interface
 * exactly — ISO date strings.
 */
export class MeetingNoteDto {
  @ApiProperty({ example: 'meet_1' }) id!: string;
  @ApiProperty({ example: 'proj_1' }) projectId!: string;
  @ApiProperty({ example: 'Q3 marketing sync' }) title!: string;
  @ApiProperty({ enum: MeetingAudience, example: 'marketing' }) audience!: MeetingAudience;
  @ApiProperty({ enum: MeetingTopic, example: 'product' }) topic!: MeetingTopic;
  @ApiProperty({ type: [String], example: ['Sara', 'Omar'] }) attendees!: string[];
  @ApiProperty({ format: 'date-time' }) date!: string;
  @ApiProperty({ example: '## Agenda\n- Launch plan', description: 'Markdown body.' }) content!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
}
