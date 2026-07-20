import { PartialType } from '@nestjs/swagger';
import { CreateCompetitorDto } from './create-competitor.dto';

/** Payload to update a competitor. All fields optional. */
export class UpdateCompetitorDto extends PartialType(CreateCompetitorDto) {}
