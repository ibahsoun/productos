import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsISO8601,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
// Prisma enums mirror @productos/shared exactly and are runtime objects.
import { MeetingAudience, MeetingTopic } from '@prisma/client';

/** Payload to create a meeting note. */
export class CreateMeetingDto {
  @ApiProperty({ example: 'Q3 marketing sync' })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title!: string;

  @ApiPropertyOptional({ enum: MeetingAudience, example: 'marketing', default: 'other' })
  @IsOptional()
  @IsEnum(MeetingAudience)
  audience?: MeetingAudience;

  @ApiPropertyOptional({ enum: MeetingTopic, example: 'product', default: 'other' })
  @IsOptional()
  @IsEnum(MeetingTopic)
  topic?: MeetingTopic;

  @ApiPropertyOptional({
    type: [String],
    example: ['Sara', 'Omar'],
    description: 'Free-form attendee names.',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  @MaxLength(120, { each: true })
  attendees?: string[];

  @ApiProperty({ format: 'date-time', example: '2026-07-12T14:00:00.000Z' })
  @IsISO8601()
  date!: string;

  @ApiPropertyOptional({ example: '## Agenda\n- Launch plan', description: 'Markdown body.' })
  @IsOptional()
  @IsString()
  @MaxLength(20000)
  content?: string;
}
