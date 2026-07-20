import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { WaveStatus } from '@prisma/client';
import { CreateWaveDto } from './create-wave.dto';

/** All create fields, each optional, plus the wave lifecycle status. */
export class UpdateWaveDto extends PartialType(CreateWaveDto) {
  @ApiPropertyOptional({ enum: WaveStatus, example: 'active' })
  @IsOptional()
  @IsEnum(WaveStatus)
  status?: WaveStatus;
}
