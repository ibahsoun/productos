import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsInt, IsOptional, Min } from 'class-validator';
import { CreateFeatureDto } from './create-feature.dto';

/** All create fields, each optional, plus `order` for reordering. */
export class UpdateFeatureDto extends PartialType(CreateFeatureDto) {
  @ApiPropertyOptional({ minimum: 0, example: 2 })
  @IsOptional()
  @IsInt()
  @Min(0)
  order?: number;
}
