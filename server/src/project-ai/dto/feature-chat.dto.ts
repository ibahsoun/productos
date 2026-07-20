import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

/** One turn of the product-copilot chat. */
export class FeatureChatMessageDto {
  @ApiProperty({ enum: ['user', 'assistant'], example: 'user' })
  @IsIn(['user', 'assistant'])
  role!: 'user' | 'assistant';

  @ApiProperty({ example: 'I want testers to rate features from a share link.' })
  @IsString()
  @MinLength(1)
  @MaxLength(4000)
  content!: string;
}

/** Full chat history (the client keeps it; nothing is persisted server-side). */
export class FeatureChatDto {
  @ApiProperty({ type: [FeatureChatMessageDto], minItems: 1, maxItems: 40 })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(40)
  @ValidateNested({ each: true })
  @Type(() => FeatureChatMessageDto)
  messages!: FeatureChatMessageDto[];
}
