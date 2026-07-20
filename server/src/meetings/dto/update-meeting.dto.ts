import { PartialType } from '@nestjs/swagger';
import { CreateMeetingDto } from './create-meeting.dto';

/** Payload to update a meeting note. All fields optional. */
export class UpdateMeetingDto extends PartialType(CreateMeetingDto) {}
