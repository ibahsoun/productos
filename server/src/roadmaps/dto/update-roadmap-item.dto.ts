import { PartialType } from '@nestjs/swagger';
import { CreateRoadmapItemDto } from './create-roadmap-item.dto';

/** All create fields, each optional. */
export class UpdateRoadmapItemDto extends PartialType(CreateRoadmapItemDto) {}
