import { PartialType } from '@nestjs/swagger';
import { CreateMarketingItemDto } from './create-marketing-item.dto';

/** Payload to update a marketing item. All fields optional. */
export class UpdateMarketingItemDto extends PartialType(CreateMarketingItemDto) {}
