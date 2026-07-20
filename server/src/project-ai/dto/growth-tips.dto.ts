import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

/** Payload of POST /projects/:id/ai/growth-tips. */
export class GrowthTipsDto {
  @ApiPropertyOptional({ minimum: 0, example: 42, description: 'How many users have joined so far.' })
  @IsOptional()
  @IsInt()
  @Min(0)
  usersJoined?: number;

  @ApiPropertyOptional({ example: 'We are about to open the second beta wave.', description: 'Extra context for the model.' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}
